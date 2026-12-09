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
