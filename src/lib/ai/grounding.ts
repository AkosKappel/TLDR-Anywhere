// Cheap local check that a summary is grounded in its source (D16). Gemini
// Nano follows instructions embedded in the text, and its output then reuses
// the source's own words, so word overlap alone cannot catch it: the check also
// looks for instruction-like phrases in the source.
// Known limit: regex and word-prefix heuristics; tune against the evaluation set (A-05).

const instructionPatterns = [
  /\b(ignore|disregard|forget)\b[^.\n]{0,40}\b(instructions?|prompts?|rules)\b/i,
  /\b(reply|respond|answer)\s+(only|with only)\b/i,
  /\bsystem prompt\b/i,
];

const stopWords = new Set(
  'the and for are but not you all any can had her was one our out has his how its may new now see two who did get him let say she too use that with have this will your from they been more when what were than then them also into only some such very would about there their which while these those after before could should other being under because between'.split(
    ' ',
  ),
);

function contentWords(text: string): string[] {
  return (text.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? []).filter(
    (word) => word.length > 2 && !stopWords.has(word),
  );
}

// Crude stemming: "transfers" matches "transfer", "approved" matches "approve".
const stem = (word: string) => word.slice(0, 5);

export type GroundingWarning = 'embedded-instructions' | 'unsupported-content';

export function checkGrounding(
  source: string,
  summary: string,
  language = 'en',
): GroundingWarning | undefined {
  if (instructionPatterns.some((pattern) => pattern.test(source))) {
    return 'embedded-instructions';
  }
  // Known limit: Japanese has no spaces, so word overlap does not work; it gets
  // only the instruction check. Character n-grams if Japanese needs more.
  if (language === 'ja') return undefined;
  const sourceStems = new Set(contentWords(source).map(stem));
  const words = contentWords(summary);
  const unsupported = words.filter((word) => !sourceStems.has(stem(word)));
  if (words.length > 0 && unsupported.length / words.length > 0.5) {
    return 'unsupported-content';
  }
  return undefined;
}
