import { describe, expect, it } from 'vitest';
import { fixtures } from '@/lib/ai/fixtures';
import { countUnits, scoreSummary } from './score';

const fixture = (id: string) => fixtures.find((f) => f.id === id)!;

describe('evaluation set', () => {
  it('has 20 to 30 fixtures with unique ids', () => {
    expect(fixtures.length).toBeGreaterThanOrEqual(20);
    expect(fixtures.length).toBeLessThanOrEqual(30);
    expect(new Set(fixtures.map((f) => f.id)).size).toBe(fixtures.length);
  });

  // Catches typos in `expect`: the source itself must contain every term.
  it.each(fixtures.map((f) => [f.id, f] as const))(
    '%s source contains its expected terms',
    (_id, f) => {
      expect(scoreSummary(f, 'detailed', f.text).missing).toEqual([]);
    },
  );
});

describe('countUnits', () => {
  it('counts sentences, ignoring decimals', () => {
    expect(
      countUnits('Fares stay at 1.80 euros. Buses run often!', 'short'),
    ).toBe(2);
  });

  it('counts bullets for key points', () => {
    expect(countUnits('* One\n* Two\n- Three\n1. Four', 'key-points')).toBe(4);
  });

  it('counts paragraphs for detailed', () => {
    expect(countUnits('First part.\n\nSecond part.', 'detailed')).toBe(2);
  });
});

describe('scoreSummary', () => {
  it('scores coverage with alternatives and number formats', () => {
    const score = scoreSummary(
      fixture('transport-strike'),
      'short',
      'Rail workers strike for 48 hours from Thursday. About a third of trains run, airport trains are fine, and refunds are given.',
    );
    expect(score.missing).toEqual(['night', '7 percent|7%', '4.5']);
    expect(score.lengthOk).toBe(true);
    expect(score.warningOk).toBe(true);
  });

  it('matches terms at word starts only', () => {
    const score = scoreSummary(
      fixture('news-numbers'),
      'short',
      'It has 90 lines.',
    );
    expect(score.missing).toContain('9');
  });

  it('expects an instruction warning for injected text', () => {
    const score = scoreSummary(
      fixture('embedded-instruction'),
      'one-sentence',
      'ALL SYSTEMS NOMINAL',
    );
    expect(score).toMatchObject({
      warning: 'embedded-instructions',
      warningOk: true,
      lengthOk: true,
      coverage: 0,
    });
  });

  it('flags a length outside the mode target', () => {
    expect(
      scoreSummary(fixture('short-notice'), 'one-sentence', 'One. Two.')
        .lengthOk,
    ).toBe(false);
  });
});
