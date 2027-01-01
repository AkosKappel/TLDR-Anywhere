// Chrome Summarizer API (Gemini Nano) adapter, the only engine (D07). Runs in
// the content script (D15): the API exists in window contexts only.
import type {
  EngineAvailability,
  SummarizeOptions,
  Summarizer,
  SummaryMode,
  SummaryRequest,
} from './types';
import { splitToFit } from './chunking';

// Minimal typing for Chrome's built-in Summarizer API, which TypeScript's DOM
// library does not include yet.
interface NativeSummarizer {
  // Each chunk is the next piece of text, not the text so far.
  summarizeStreaming(
    text: string,
    options?: { signal?: AbortSignal },
  ): ReadableStream<string>;
  destroy(): void;
  // Input limit and size in tokens (writing-assistance-apis explainer).
  inputQuota?: number;
  measureInputUsage?(text: string): Promise<number>;
}
interface NativeSummarizerOptions {
  type: 'tldr' | 'key-points';
  length: 'short' | 'medium' | 'long';
  format: 'plain-text';
  expectedInputLanguages: string[];
  outputLanguage: string;
}
interface NativeCreateOptions extends NativeSummarizerOptions {
  signal?: AbortSignal;
  monitor?: (monitor: EventTarget) => void;
}
interface NativeSummarizerStatic {
  availability(options: NativeSummarizerOptions): Promise<string>;
  create(options: NativeCreateOptions): Promise<NativeSummarizer>;
}
declare global {
  var Summarizer: NativeSummarizerStatic | undefined;
}

// SPEC section 3: Short is 2 to 3 sentences, Key points 3 to 5 bullets.
// Chrome's lengths: tldr short/medium/long = 1/3/5 sentences, key-points = 3/5/7.
// `part`: each part of a long text becomes 7 key points, which are then
// summarized in the requested mode (A-01).
const modes: Record<
  SummaryMode | 'part',
  Pick<NativeSummarizerOptions, 'type' | 'length'>
> = {
  part: { type: 'key-points', length: 'long' },
  'one-sentence': { type: 'tldr', length: 'short' },
  short: { type: 'tldr', length: 'medium' },
  'key-points': { type: 'key-points', length: 'medium' },
  detailed: { type: 'tldr', length: 'long' },
};

function nativeOptions(
  mode: SummaryMode | 'part',
  language = 'en',
): NativeSummarizerOptions {
  return {
    ...modes[mode],
    format: 'plain-text',
    expectedInputLanguages: [language],
    outputLanguage: language,
  };
}

// Rounds of summarizing parts before giving up on a text as too long.
const maxRounds = 3;

// 10% below the limit leaves room for separators and for tokens that merge
// where parts are joined. Without a reported limit, text is never split.
function budget(session: NativeSummarizer): number {
  return Math.floor((session.inputQuota ?? Infinity) * 0.9);
}

function measure(session: NativeSummarizer, text: string): Promise<number> {
  // Estimate: about 4 characters per English token; 3 errs on the safe side.
  return session.measureInputUsage
    ? session.measureInputUsage(text)
    : Promise.resolve(Math.ceil(text.length / 3));
}

export function createChromeSummarizer(): Summarizer {
  // Creating a session took 2 to 9 s in the spike, so keep one per mode and language.
  const sessions = new Map<string, Promise<NativeSummarizer>>();
  // All sessions share one model download, so its progress goes to the latest
  // request: the popup that started it may be closed by now.
  let onProgress: SummarizeOptions['onDownloadProgress'];
  let downloaded = 1;
  // Key points of the last long text's parts. They are the same for every
  // mode, so switching mode does not summarize the whole text again.
  let lastText = '';
  const partSummaries = new Map<string, string>();

  function getSession(
    api: NativeSummarizerStatic,
    mode: SummaryMode | 'part',
    language: string,
  ): Promise<NativeSummarizer> {
    const key = `${mode}:${language}`;
    let session = sessions.get(key);
    if (!session) {
      // Creating may start the model download, which needs a user gesture.
      // No signal here: Chrome destroys a session when its create() signal
      // aborts, and this one outlives the popup that created it.
      session = api.create({
        ...nativeOptions(mode, language),
        // Chrome reports `loaded` as a fraction from 0 to 1.
        monitor: (monitor) =>
          monitor.addEventListener('downloadprogress', (event) => {
            if ('loaded' in event && typeof event.loaded === 'number') {
              downloaded = event.loaded;
              onProgress?.(downloaded);
            }
          }),
      });
      sessions.set(key, session);
      void session.catch(() => {
        sessions.delete(key);
        downloaded = 1;
      });
    }
    return session;
  }

  async function read(
    session: NativeSummarizer,
    key: string,
    text: string,
    signal?: AbortSignal,
    onText?: (textSoFar: string) => void,
  ): Promise<string> {
    let result = '';
    try {
      const reader = session.summarizeStreaming(text, { signal }).getReader();
      // Chrome streams new pieces of text, not the text so far.
      for (
        let chunk = await reader.read();
        !chunk.done;
        chunk = await reader.read()
      ) {
        result += chunk.value;
        onText?.(result);
      }
    } catch (error) {
      // A failed session may be unusable; the next request creates a new one.
      if (!signal?.aborted) {
        sessions.delete(key);
        session.destroy();
      }
      throw error;
    }
    return result;
  }

  return {
    async availability(language?: string): Promise<EngineAvailability> {
      if (!globalThis.Summarizer) return 'unavailable';
      const state = await globalThis.Summarizer.availability(
        nativeOptions('short', language),
      );
      if (state === 'available') return 'ready';
      if (state === 'downloadable' || state === 'downloading') {
        return 'setup-required';
      }
      return 'unavailable';
    },

    async summarize(request: SummaryRequest, options: SummarizeOptions = {}) {
      const { signal, fresh, onText, onPart } = options;
      const api = globalThis.Summarizer;
      if (!api) throw new Error('The Chrome Summarizer API is not available.');
      const start = performance.now();
      const language = request.language ?? 'en';
      onProgress = options.onDownloadProgress;
      // Joining a running download: do not wait for its next event.
      if (downloaded < 1) onProgress?.(downloaded);
      if (fresh || request.text !== lastText) partSummaries.clear();
      lastText = request.text;
      const final = await getSession(api, request.mode, language);
      // Closed or switched to another mode while the session was created.
      signal?.throwIfAborted();
      let input = request.text;
      // Too long for one call: summarize each part as key points, then
      // summarize those, until the text fits (SPEC section 6).
      for (
        let round = 0;
        (await measure(final, input)) > budget(final);
        round++
      ) {
        if (round === maxRounds) {
          throw new DOMException(
            'The text is too long to summarize.',
            'QuotaExceededError',
          );
        }
        const part = await getSession(api, 'part', language);
        const parts = await splitToFit(
          input,
          (text) => measure(part, text),
          budget(part),
        );
        const summaries: string[] = [];
        for (const [index, text] of parts.entries()) {
          let summary = partSummaries.get(text);
          if (summary === undefined) {
            onPart?.(index + 1, parts.length);
            summary = await read(part, `part:${language}`, text, signal);
            // A newer request for another text may have cleared the map.
            if (lastText === request.text) partSummaries.set(text, summary);
          }
          summaries.push(summary);
        }
        input = summaries.join('\n\n');
      }
      const text = await read(
        final,
        `${request.mode}:${language}`,
        input,
        signal,
        onText,
      );
      return {
        text,
        engine: 'chrome-summarizer',
        elapsedMs: Math.round(performance.now() - start),
      };
    },
  };
}
