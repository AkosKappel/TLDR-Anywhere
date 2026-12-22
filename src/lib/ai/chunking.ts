// Splits long text into parts that each fit the engine's input limit (A-01).
// Splits on paragraphs, then sentences, then words, and never drops text:
// SPEC section 6 forbids silent truncation.

/** Input size in the engine's units (Chrome: tokens). */
export type Measure = (text: string) => Promise<number>;

interface Unit {
  text: string;
  size: number;
  // Goes before this unit when it is packed after another one.
  separator: string;
}

const levels = [
  { split: /\n\n/, separator: '\n\n' },
  { split: /(?<=[.!?])\s+/, separator: ' ' },
  { split: /(?<=[。！？])/, separator: '' }, // Japanese: no space between sentences
  { split: /\s+/, separator: ' ' },
];

async function units(
  text: string,
  separator: string,
  level: number,
  measure: Measure,
  budget: number,
): Promise<Unit[]> {
  const size = await measure(text);
  if (size <= budget) return [{ text, size, separator }];
  const next = levels[level];
  // A single word over the limit: nothing left to split on.
  if (!next) {
    throw new DOMException(
      'A single word is over the input limit.',
      'QuotaExceededError',
    );
  }
  const parts = text.split(next.split).filter(Boolean);
  const result: Unit[] = [];
  for (const [index, part] of parts.entries()) {
    result.push(
      ...(await units(
        part,
        index === 0 ? separator : next.separator,
        level + 1,
        measure,
        budget,
      )),
    );
  }
  return result;
}

/** Parts in order, each at most `budget`; joined, they give back the text. */
export async function splitToFit(
  text: string,
  measure: Measure,
  budget: number,
): Promise<string[]> {
  const parts: { text: string; size: number }[] = [];
  for (const unit of await units(text, '', 0, measure, budget)) {
    const last = parts.at(-1);
    // Known limit: sizes add up per unit; the caller's budget leaves a margin
    // for the separators and for tokens that merge across a join.
    if (last && last.size + unit.size <= budget) {
      last.text += unit.separator + unit.text;
      last.size += unit.size;
    } else {
      parts.push({ text: unit.text, size: unit.size });
    }
  }
  return parts.map((part) => part.text);
}
