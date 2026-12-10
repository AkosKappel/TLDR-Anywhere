// Picks the summary language from Chrome's language detection (A-03, D26).
// Summaries are in the language of the text when the Summarizer API supports it.

// Chrome Summarizer API docs (updated 2025-07-30): en, ja, es, de and fr.
export const supportedLanguages = ['en', 'es', 'ja', 'de', 'fr'];

// Shape of chrome.i18n.detectLanguage's result.
export interface Detection {
  isReliable: boolean;
  languages: { language: string; percentage: number }[];
}

export type LanguageChoice = { language: string } | { unsupported: string };

export function chooseLanguage(detection: Detection): LanguageChoice {
  const top = detection.languages
    .toSorted((a, b) => b.percentage - a.percentage)[0]
    ?.language.split('-')[0]
    ?.toLowerCase();
  // Unsure (short or mixed text): English, as before detection existed.
  if (!detection.isReliable || !top || top === 'und') return { language: 'en' };
  return supportedLanguages.includes(top)
    ? { language: top }
    : { unsupported: top };
}

const names = new Intl.DisplayNames(['en'], { type: 'language' });
const name = (code: string) => names.of(code) ?? code;

export function unsupportedMessage(code: string): string {
  const list = supportedLanguages.map(name);
  return `This text looks like ${name(code)}. TLDR Anywhere can summarize ${list.slice(0, -1).join(', ')} and ${list.at(-1)} text.`;
}
