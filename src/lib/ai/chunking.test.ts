import { describe, expect, it } from 'vitest';
import { splitToFit } from './chunking';

// One unit per word keeps the expected parts easy to count.
const words = async (text: string) => text.split(/\s+/).filter(Boolean).length;

describe('splitToFit', () => {
  it('returns short text as one part', async () => {
    expect(await splitToFit('one two\n\nthree', words, 10)).toEqual([
      'one two\n\nthree',
    ]);
  });

  it('packs whole paragraphs into each part', async () => {
    const text = 'a b c\n\nd e f\n\ng h i\n\nj k';
    expect(await splitToFit(text, words, 6)).toEqual([
      'a b c\n\nd e f',
      'g h i\n\nj k',
    ]);
  });

  it('splits a long paragraph on sentences, then words', async () => {
    const text = 'One two three. Four five six. Seven eight nine ten eleven.';
    const parts = await splitToFit(text, words, 4);
    // Words of the over-long sentence fill the space left in a part.
    expect(parts).toEqual([
      'One two three.',
      'Four five six. Seven',
      'eight nine ten eleven.',
    ]);
  });

  it('never drops or reorders text', async () => {
    const text =
      'Alpha beta gamma delta. Epsilon zeta.\n\nEta theta iota kappa lambda mu nu.\n\nXi.';
    const parts = await splitToFit(text, words, 3);
    for (const part of parts) expect(await words(part)).toBeLessThanOrEqual(3);
    expect(parts.join(' ').split(/\s+/)).toEqual(text.split(/\s+/));
  });

  it('fails instead of cutting a single word over the limit', async () => {
    await expect(
      splitToFit('supercalifragilistic', async (t) => t.length, 5),
    ).rejects.toMatchObject({ name: 'QuotaExceededError' });
  });

  it('splits Japanese on sentences without adding spaces', async () => {
    const text = '一つ目の文です。二つ目の文です。三つ目の文です。';
    const parts = await splitToFit(text, async (t) => t.length, 16);
    expect(parts).toEqual([
      '一つ目の文です。二つ目の文です。',
      '三つ目の文です。',
    ]);
  });
});
