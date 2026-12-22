/**
 * Collapses whitespace inside paragraphs while keeping paragraph breaks,
 * so chunking can later split on paragraph boundaries.
 */
export function normalizeText(text: string): string {
  return text
    .split(/\n\s*\n/)
    .map((paragraph) => paragraph.replace(/\s+/g, ' ').trim())
    .filter(Boolean)
    .join('\n\n');
}

const segmenter = new Intl.Segmenter(undefined, { granularity: 'word' });

/**
 * Whether the text has at least `min` words. Uses the browser's word
 * segmentation: Japanese has no spaces to count words by.
 */
export function hasWords(text: string, min: number): boolean {
  let count = 0;
  for (const { isWordLike } of segmenter.segment(text)) {
    if (isWordLike && ++count >= min) return true;
  }
  return false;
}
