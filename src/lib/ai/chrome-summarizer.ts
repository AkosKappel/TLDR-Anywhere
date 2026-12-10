// Chrome Summarizer API (Gemini Nano) adapter, the only engine (D07). Runs in
// the content script (D15): the API exists in window contexts only.
import type {
  EngineAvailability,
  SummarizeOptions,
  Summarizer,
  SummaryMode,
  SummaryRequest,
} from './types';

// Minimal typing for Chrome's built-in Summarizer API, which TypeScript's DOM
// library does not include yet.
interface NativeSummarizer {
  // Each chunk is the next piece of text, not the text so far.
  summarizeStreaming(
    text: string,
    options?: { signal?: AbortSignal },
  ): ReadableStream<string>;
  destroy(): void;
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
const modes: Record<
  SummaryMode,
  Pick<NativeSummarizerOptions, 'type' | 'length'>
> = {
  'one-sentence': { type: 'tldr', length: 'short' },
  short: { type: 'tldr', length: 'medium' },
  'key-points': { type: 'key-points', length: 'medium' },
  detailed: { type: 'tldr', length: 'long' },
};

function nativeOptions(
  mode: SummaryMode,
  language = 'en',
): NativeSummarizerOptions {
  return {
    ...modes[mode],
    format: 'plain-text',
    expectedInputLanguages: [language],
    outputLanguage: language,
  };
}

export function createChromeSummarizer(): Summarizer {
  // Creating a session took 2 to 9 s in the spike, so keep one per mode and language.
  const sessions = new Map<string, Promise<NativeSummarizer>>();

  return {
    async availability(): Promise<EngineAvailability> {
      if (!globalThis.Summarizer) return 'unavailable';
      const state = await globalThis.Summarizer.availability(
        nativeOptions('short'),
      );
      if (state === 'available') return 'ready';
      if (state === 'downloadable' || state === 'downloading') {
        return 'setup-required';
      }
      return 'unavailable';
    },

    async summarize(request: SummaryRequest, options: SummarizeOptions = {}) {
      const { signal, onDownloadProgress, onText } = options;
      const api = globalThis.Summarizer;
      if (!api) throw new Error('The Chrome Summarizer API is not available.');
      const start = performance.now();
      const key = `${request.mode}:${request.language ?? 'en'}`;
      let session = sessions.get(key);
      if (!session) {
        // Creating may start the model download, which needs a user gesture.
        // No signal here: Chrome destroys a session when its create() signal
        // aborts, and this one outlives the popup that created it.
        session = api.create({
          ...nativeOptions(request.mode, request.language),
          // Chrome reports `loaded` as a fraction from 0 to 1.
          monitor: (monitor) =>
            monitor.addEventListener('downloadprogress', (event) => {
              if ('loaded' in event && typeof event.loaded === 'number') {
                onDownloadProgress?.(event.loaded);
              }
            }),
        });
        sessions.set(key, session);
        void session.catch(() => sessions.delete(key));
      }
      let text = '';
      try {
        const reader = (await session)
          .summarizeStreaming(request.text, { signal })
          .getReader();
        // Chrome streams new pieces of text, not the text so far.
        for (
          let chunk = await reader.read();
          !chunk.done;
          chunk = await reader.read()
        ) {
          text += chunk.value;
          onText?.(text);
        }
      } catch (error) {
        // A failed session may be unusable; the next request creates a new one.
        if (!signal?.aborted) sessions.delete(key);
        throw error;
      }
      return {
        text,
        engine: 'chrome-summarizer',
        elapsedMs: Math.round(performance.now() - start),
      };
    },
  };
}
