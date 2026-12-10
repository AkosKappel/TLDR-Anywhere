import { describe, expect, it } from 'vitest';
import { chooseLanguage, unsupportedMessage } from './language';

const detected = (language: string, isReliable = true) => ({
  isReliable,
  languages: [
    { language: 'en', percentage: 10 },
    { language, percentage: 90 },
  ],
});

describe('chooseLanguage', () => {
  it('uses the main supported language', () => {
    expect(chooseLanguage(detected('de'))).toEqual({ language: 'de' });
  });

  it('drops the region from the code', () => {
    expect(chooseLanguage(detected('fr-CA'))).toEqual({ language: 'fr' });
  });

  it('reports an unsupported language', () => {
    expect(chooseLanguage(detected('hu'))).toEqual({ unsupported: 'hu' });
  });

  it('falls back to English when unsure', () => {
    expect(chooseLanguage(detected('hu', false))).toEqual({ language: 'en' });
    expect(chooseLanguage({ isReliable: true, languages: [] })).toEqual({
      language: 'en',
    });
    expect(chooseLanguage(detected('und'))).toEqual({ language: 'en' });
  });
});

it('names the languages in the message', () => {
  expect(unsupportedMessage('hu')).toBe(
    'This text looks like Hungarian. TLDR Anywhere can summarize English, Spanish, Japanese, German and French text.',
  );
});
