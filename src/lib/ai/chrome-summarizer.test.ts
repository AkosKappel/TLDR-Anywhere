import { afterEach, describe, expect, it, vi } from 'vitest';
import { createChromeSummarizer } from './chrome-summarizer';

function streamOf(chunks: string[]) {
  return new ReadableStream<string>({
    start(controller) {
      for (const chunk of chunks) controller.enqueue(chunk);
      controller.close();
    },
  });
}

function stubApi(state = 'available') {
  const summarize = vi.fn<(text: string) => ReadableStream<string>>((text) =>
    streamOf(['summary ', `of ${text}`]),
  );
  const session = {
    summarizeStreaming: summarize,
    destroy: vi.fn<() => void>(),
  };
  const api = {
    availability: vi.fn<() => Promise<string>>(async () => state),
    create: vi.fn<
      (options: {
        monitor?: (m: EventTarget) => void;
      }) => Promise<typeof session>
    >(async () => session),
  };
  vi.stubGlobal('Summarizer', api);
  return { api, summarize, destroy: session.destroy };
}

// Quota in words: 10, so 9 with the margin.
function stubLimitedApi(summarizeText: (text: string) => string) {
  const summarize = vi.fn<(text: string) => ReadableStream<string>>((text) =>
    streamOf([summarizeText(text)]),
  );
  const session = {
    summarizeStreaming: summarize,
    destroy: vi.fn<() => void>(),
    inputQuota: 10,
    measureInputUsage: async (text: string) =>
      text.split(/\s+/).filter(Boolean).length,
  };
  const api = {
    availability: vi.fn<() => Promise<string>>(async () => 'available'),
    create: vi.fn<
      (options: { type: string; length: string }) => Promise<typeof session>
    >(async () => session),
  };
  vi.stubGlobal('Summarizer', api);
  return { api, summarize };
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('createChromeSummarizer', () => {
  it('is unavailable when the API is not exposed', async () => {
    vi.stubGlobal('Summarizer', undefined);
    expect(await createChromeSummarizer().availability()).toBe('unavailable');
  });

  it.each([
    ['available', 'ready'],
    ['downloadable', 'setup-required'],
    ['downloading', 'setup-required'],
    ['unavailable', 'unavailable'],
  ])('maps %s to %s', async (state, expected) => {
    stubApi(state);
    expect(await createChromeSummarizer().availability()).toBe(expected);
  });

  it('maps modes to Chrome summary types and lengths', async () => {
    const { api } = stubApi();
    const engine = createChromeSummarizer();
    await engine.summarize({ text: 'a', mode: 'short' });
    await engine.summarize({ text: 'a', mode: 'key-points' });
    await engine.summarize({ text: 'a', mode: 'detailed', language: 'es' });
    await engine.summarize({ text: 'a', mode: 'one-sentence' });
    expect(api.create.mock.calls.map(([options]) => options)).toEqual([
      expect.objectContaining({
        type: 'tldr',
        length: 'medium',
        outputLanguage: 'en',
      }),
      expect.objectContaining({ type: 'key-points', length: 'medium' }),
      expect.objectContaining({
        type: 'tldr',
        length: 'long',
        outputLanguage: 'es',
      }),
      expect.objectContaining({ type: 'tldr', length: 'short' }),
    ]);
  });

  it('reuses one session per mode and passes the abort signal', async () => {
    const { api, summarize } = stubApi();
    const engine = createChromeSummarizer();
    const signal = new AbortController().signal;
    await engine.summarize({ text: 'one', mode: 'short' });
    const result = await engine.summarize(
      { text: 'two', mode: 'short' },
      { signal },
    );
    expect(api.create).toHaveBeenCalledTimes(1);
    expect(summarize).toHaveBeenLastCalledWith('two', { signal });
    // Chrome destroys a session when its create() signal aborts.
    expect(api.create.mock.calls[0]?.[0]).not.toHaveProperty('signal');
    expect(result).toMatchObject({
      text: 'summary of two',
      engine: 'chrome-summarizer',
    });
  });

  it('retries session creation after a failure', async () => {
    const { api } = stubApi();
    api.create.mockRejectedValueOnce(new Error('needs a user gesture'));
    const engine = createChromeSummarizer();
    await expect(
      engine.summarize({ text: 'a', mode: 'short' }),
    ).rejects.toThrow('user gesture');
    await engine.summarize({ text: 'a', mode: 'short' });
    expect(api.create).toHaveBeenCalledTimes(2);
  });

  it('reports model download progress while creating a session', async () => {
    const { api } = stubApi();
    api.create.mockImplementationOnce(async (options) => {
      const monitor = new EventTarget();
      options.monitor?.(monitor);
      monitor.dispatchEvent(
        Object.assign(new Event('downloadprogress'), { loaded: 0.5 }),
      );
      return {
        summarizeStreaming: vi.fn<(text: string) => ReadableStream<string>>(
          () => streamOf(['done']),
        ),
        destroy: vi.fn<() => void>(),
      };
    });
    const progress: number[] = [];
    await createChromeSummarizer().summarize(
      { text: 'a', mode: 'short' },
      { onDownloadProgress: (fraction) => progress.push(fraction) },
    );
    expect(progress).toEqual([0.5]);
  });

  it('reports a running download to the latest request', async () => {
    const { api, summarize } = stubApi();
    const monitor = new EventTarget();
    const { promise, resolve } = Promise.withResolvers<void>();
    api.create.mockImplementationOnce(async (options) => {
      options.monitor?.(monitor);
      await promise;
      return { summarizeStreaming: summarize, destroy: vi.fn<() => void>() };
    });
    const engine = createChromeSummarizer();
    const closed = new AbortController();
    const seen: string[] = [];
    const first = engine.summarize(
      { text: 'a', mode: 'short' },
      { signal: closed.signal, onDownloadProgress: () => seen.push('first') },
    );
    closed.abort();
    const second = engine.summarize(
      { text: 'b', mode: 'short' },
      { onDownloadProgress: () => seen.push('second') },
    );
    monitor.dispatchEvent(
      Object.assign(new Event('downloadprogress'), { loaded: 0.5 }),
    );
    resolve();
    await expect(first).rejects.toMatchObject({ name: 'AbortError' });
    await second;
    expect(seen).toEqual(['second']);
    // The closed popup's text is never sent to the model.
    expect(summarize.mock.calls.map(([text]) => text)).toEqual(['b']);
  });

  it('reports the summary so far while it streams', async () => {
    stubApi();
    const seen: string[] = [];
    const result = await createChromeSummarizer().summarize(
      { text: 'x', mode: 'short' },
      { onText: (text) => seen.push(text) },
    );
    expect(seen).toEqual(['summary ', 'summary of x']);
    expect(result.text).toBe('summary of x');
  });

  it('creates a new session after summarizing fails', async () => {
    const { api, summarize, destroy } = stubApi();
    summarize.mockImplementationOnce(() => {
      throw new DOMException('destroyed', 'InvalidStateError');
    });
    const engine = createChromeSummarizer();
    await expect(
      engine.summarize({ text: 'a', mode: 'short' }),
    ).rejects.toThrow('destroyed');
    expect(destroy).toHaveBeenCalledTimes(1);
    await engine.summarize({ text: 'a', mode: 'short' });
    expect(api.create).toHaveBeenCalledTimes(2);
  });

  it('keeps the session when the caller cancels', async () => {
    const { api, summarize } = stubApi();
    const controller = new AbortController();
    summarize.mockImplementationOnce(() => {
      controller.abort();
      throw new DOMException('cancelled', 'AbortError');
    });
    const engine = createChromeSummarizer();
    await expect(
      engine.summarize(
        { text: 'a', mode: 'short' },
        { signal: controller.signal },
      ),
    ).rejects.toThrow('cancelled');
    await engine.summarize({ text: 'a', mode: 'short' });
    expect(api.create).toHaveBeenCalledTimes(1);
  });

  describe('long text', () => {
    const long = 'a b c d e\n\nf g h i j\n\nk l m n o';

    it('summarizes each part as key points, then the joined parts', async () => {
      let count = 0;
      const { api, summarize } = stubLimitedApi(() => `s${++count}`);
      const onPart = vi.fn<(part: number, total: number) => void>();
      const result = await createChromeSummarizer().summarize(
        { text: long, mode: 'short' },
        { onPart },
      );
      expect(api.create.mock.calls.map(([o]) => [o.type, o.length])).toEqual([
        ['tldr', 'medium'],
        ['key-points', 'long'],
      ]);
      expect(summarize.mock.calls.map(([text]) => text)).toEqual([
        'a b c d e',
        'f g h i j',
        'k l m n o',
        's1\n\ns2\n\ns3',
      ]);
      expect(onPart.mock.calls).toEqual([
        [1, 3],
        [2, 3],
        [3, 3],
      ]);
      expect(result.text).toBe('s4');
    });

    it('reuses the parts in another mode, unless asked for fresh ones', async () => {
      const { summarize } = stubLimitedApi(() => 'key point');
      const engine = createChromeSummarizer();
      await engine.summarize({ text: long, mode: 'short' });
      expect(summarize).toHaveBeenCalledTimes(4);
      await engine.summarize({ text: long, mode: 'detailed' });
      expect(summarize).toHaveBeenCalledTimes(5);
      await engine.summarize({ text: long, mode: 'short' }, { fresh: true });
      expect(summarize).toHaveBeenCalledTimes(9);
      await engine.summarize({ text: `${long} p`, mode: 'short' });
      expect(summarize).toHaveBeenCalledTimes(13);
    });

    it('fails as too long when summaries do not get shorter', async () => {
      stubLimitedApi((text) => text);
      await expect(
        createChromeSummarizer().summarize({ text: long, mode: 'short' }),
      ).rejects.toMatchObject({ name: 'QuotaExceededError' });
    });
  });
});
