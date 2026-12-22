import { describe, expect, it } from 'vitest';
import { hasWords, normalizeText } from './normalize';

describe('normalizeText', () => {
  it('collapses whitespace within a paragraph', () => {
    expect(normalizeText('  one\ttwo \n three  ')).toBe('one two three');
  });

  it('keeps paragraph breaks and drops empty paragraphs', () => {
    expect(normalizeText('first\n\n \n\n\nsecond\r\n \r\nthird')).toBe(
      'first\n\nsecond\n\nthird',
    );
  });

  it('returns an empty string for whitespace-only input', () => {
    expect(normalizeText(' \n\n\t ')).toBe('');
  });
});

describe('hasWords', () => {
  it('counts words, not punctuation', () => {
    expect(hasWords('One, two - three!', 3)).toBe(true);
    expect(hasWords('One, two - three!', 4)).toBe(false);
    expect(hasWords('', 1)).toBe(false);
  });

  it('counts Japanese words without spaces', () => {
    expect(
      hasWords('市議会は火曜日に新しいバス路線網を承認しました。', 8),
    ).toBe(true);
  });
});
