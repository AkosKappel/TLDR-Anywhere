import { describe, expect, it } from 'vitest';
import { normalizeText } from './normalize';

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
