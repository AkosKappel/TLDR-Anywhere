import { beforeEach, describe, expect, it } from 'vitest';
import { fakeBrowser } from 'wxt/testing/fake-browser';
import {
  cacheKey,
  clearCache,
  countCached,
  getCached,
  limit,
  putCached,
} from './summary-cache';

describe('summary cache', () => {
  beforeEach(() => fakeBrowser.reset());

  it('keys by text, mode and language without storing the text', async () => {
    const key = await cacheKey('Secret text', 'short', 'en');
    expect(key).toMatch(/^[0-9a-f]{64}$/);
    expect(await cacheKey('Secret text', 'short', 'en')).toBe(key);
    expect(await cacheKey('Secret text', 'detailed', 'en')).not.toBe(key);
    expect(await cacheKey('Secret text', 'short', 'de')).not.toBe(key);
    await putCached(key, 'A summary.');
    expect(JSON.stringify(await fakeBrowser.storage.local.get())).not.toContain(
      'Secret',
    );
  });

  it('returns a saved summary and replaces it when saved again', async () => {
    await putCached('a', 'First.');
    await putCached('a', 'Second.');
    expect(await getCached('a')).toBe('Second.');
    expect(await getCached('b')).toBeUndefined();
    expect(await countCached()).toBe(1);
  });

  it(`keeps the newest ${limit} summaries`, async () => {
    for (let index = 0; index <= limit; index++) {
      await putCached(`k${index}`, `Summary ${index}.`);
    }
    expect(await countCached()).toBe(limit);
    expect(await getCached('k0')).toBeUndefined();
    expect(await getCached(`k${limit}`)).toBe(`Summary ${limit}.`);
  });

  it('clears everything', async () => {
    await putCached('a', 'First.');
    await clearCache();
    expect(await countCached()).toBe(0);
  });

  it('ignores malformed stored data', async () => {
    await fakeBrowser.storage.local.set({ summaries: [{ key: 1 }, 'x'] });
    expect(await countCached()).toBe(0);
  });
});
