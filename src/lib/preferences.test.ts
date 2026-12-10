import { beforeEach, describe, expect, it } from 'vitest';
import { fakeBrowser } from 'wxt/testing/fake-browser';
import {
  getPreferences,
  parsePreferences,
  setPreferences,
} from './preferences';

describe('parsePreferences', () => {
  it('uses Short and the system theme when nothing is stored', () => {
    expect(parsePreferences(undefined)).toEqual({
      mode: 'short',
      theme: 'system',
      cache: false,
    });
  });

  it('keeps valid stored values', () => {
    expect(
      parsePreferences({ mode: 'one-sentence', theme: 'dark', cache: true }),
    ).toEqual({ mode: 'one-sentence', theme: 'dark', cache: true });
  });

  it('replaces unknown or wrongly typed values with defaults', () => {
    expect(
      parsePreferences({ mode: 'headline', theme: 1, cache: 'yes' }),
    ).toEqual({
      mode: 'short',
      theme: 'system',
      cache: false,
    });
    expect(parsePreferences('dark')).toEqual({
      mode: 'short',
      theme: 'system',
      cache: false,
    });
  });
});

describe('setPreferences', () => {
  beforeEach(() => fakeBrowser.reset());

  it('changes one preference and keeps the other', async () => {
    await setPreferences({ theme: 'dark' });
    await setPreferences({ mode: 'detailed' });
    expect(await getPreferences()).toEqual({
      mode: 'detailed',
      theme: 'dark',
      cache: false,
    });
  });
});
