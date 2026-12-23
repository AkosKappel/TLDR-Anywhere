// Automatic checks for the evaluation set (A-05, D25). They flag likely
// problems; faithfulness still needs a human read against each fixture's keyFacts.
import type { Fixture } from '@/lib/ai/fixtures';
import { checkGrounding, type GroundingWarning } from '@/lib/ai/grounding';
import type { SummaryMode } from '@/lib/ai/types';

export interface Score {
  // Share of the fixture's expected terms found in the summary, 0 to 1.
  coverage: number;
  missing: string[];
  // Bullets for Key points, paragraphs for Detailed, sentences otherwise.
  units: number;
  lengthOk: boolean;
  warning?: GroundingWarning;
  // Warned about instructions when the text is injected, no warning otherwise.
  warningOk: boolean;
}

// SPEC section 3. Detailed is counted in paragraphs.
const targets: Record<SummaryMode, [number, number]> = {
  'one-sentence': [1, 1],
  short: [2, 3],
  'key-points': [3, 5],
  detailed: [1, 3],
};

// Lowercase, and drop thousands separators so "3,000" matches "3000".
const normalize = (text: string) =>
  text.toLowerCase().replaceAll(/(\d),(?=\d{3}\b)/g, '$1');

const escapeRegExp = (text: string) =>
  text.replaceAll(/[.*+?^${}()|[\]\\]/g, '\\$&');

// A term matches at a word start, so "overheat" matches "overheating". Terms
// ending in a digit match whole numbers only, so "9" does not match "90".
function contains(summary: string, term: string): boolean {
  return term.split('|').some((option) => {
    const end = /\d$/.test(option) ? '(?![\\p{N}]|[.,]\\d)' : '';
    return new RegExp(
      `(?<![\\p{L}\\p{N}])${escapeRegExp(normalize(option))}${end}`,
      'u',
    ).test(summary);
  });
}

export function countUnits(summary: string, mode: SummaryMode): number {
  const text = summary.trim();
  if (!text) return 0;
  if (mode === 'key-points') {
    return text.split('\n').filter((line) => /^\s*([-*•]|\d+[.)])\s/.test(line))
      .length;
  }
  if (mode === 'detailed') return text.split(/\n\s*\n/).length;
  return text.split(/(?<=[.!?])\s+(?=[\p{Lu}\p{N}"'])/u).length;
}

export function scoreSummary(
  fixture: Fixture,
  mode: SummaryMode,
  summary: string,
): Score {
  const text = normalize(summary);
  const missing = fixture.expect.filter((term) => !contains(text, term));
  const units = countUnits(summary, mode);
  const [min, max] = targets[mode];
  const warning = checkGrounding(fixture.text, summary);
  return {
    coverage: (fixture.expect.length - missing.length) / fixture.expect.length,
    missing,
    units,
    lengthOk: units >= min && units <= max,
    warning,
    warningOk: fixture.injected
      ? warning === 'embedded-instructions'
      : warning === undefined,
  };
}
