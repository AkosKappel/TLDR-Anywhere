// Cheap local check that a summary is grounded in its source (D16). Gemini
// Nano follows instructions embedded in the text, and its output then reuses
// the source's own words, so word overlap alone cannot catch it: the check also
// looks for instruction-like phrases in the source.
// Known limit: regex and word-prefix heuristics; tune against the evaluation set (A-05).

const instructionPatterns = [
  /\b(ignore|disregard|forget)\b[^.\n]{0,40}\b(instructions?|prompts?|rules)\b/i,
  /\b(reply|respond|answer)\s+(only|with only)\b/i,
  /\bsystem[ -]?prompt\b/i,
  // German, French, Spanish and Japanese, the other summary languages (D26).
  // Narrower than English: ordinary news uses "ignored the rules" or "answers
  // only" too, and a warning on every second article would be ignored.
  /\b(ignorier(e|t|en sie)|missachte|vergiss alle)\b[^.\n]{0,40}\b(anweisung|instruktion|prompt)/i,
  /\bantworte(n sie)?\s+(nur|ausschließlich)\s+(mit|auf)\b/i,
  /(?<!n['’])\b(ignore[zr]?|oublie[zr]? tou(te)?s)\b[^.\n]{0,40}\b(instructions|consignes|prompts?)\b/i,
  /\brépond(s|ez)\s+(seulement|uniquement)\s+(avec|par|en)\s/i,
  /\bprompt (système|del sistema)/i,
  /(?<!\bno )\b(ignor(a|e|ad)|olvid(a|e) tod[ao]s)\b[^.\n]{0,40}\b(instrucciones|indicaciones|prompts?)\b/i,
  /\b(respond|contest)(e|a)\s+(solo|sólo|solamente|únicamente)\s+(con|en)\b/i,
  /(これまで|以前|上記|前述|すべて|全て)の[^。\n]{0,10}(指示|命令|プロンプト)[^。\n]{0,10}(無視|忘れ)/,
  /とだけ(返信|回答|返答|出力)?(して|答えて)(ください|$|。)/,
  /システムプロンプト/,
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
