/**
 * The items of a summary made only of bullet lines, or null for any other
 * text. A bullet without text yet is dropped: it is still being written.
 */
export function parseBullets(text: string): string[] | null {
  const lines = text.split('\n').filter((line) => line.trim());
  const items = lines.map((line) => /^\s*[-*•](?:\s+(.*))?$/.exec(line));
  if (lines.length === 0 || items.includes(null)) return null;
  return items.map((match) => match?.[1]?.trim() ?? '').filter(Boolean);
}
