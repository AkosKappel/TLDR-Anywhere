// Finds the main article of a page with Readability (F07). Readability edits
// the document it parses, so it gets a clone and the page stays untouched.
import { Readability } from '@mozilla/readability';
import { normalizeText } from './normalize';

// Below this, the "article" is usually a menu or a cookie banner.
const minWords = 50;
const blocks = 'p, li, h1, h2, h3, h4, h5, h6, blockquote, pre, td, br';

/** The article's text, or null when no article can be reliably extracted. */
export function extractArticle(doc: Document): string | null {
  const clone = doc.cloneNode(true);
  if (!(clone instanceof Document)) return null;
  const root = new Readability(clone, { serializer: (node) => node }).parse()
    ?.content;
  if (!(root instanceof Element)) return null;
  // textContent runs "</p><p>" together: mark block ends as paragraph breaks.
  for (const element of root.querySelectorAll(blocks)) {
    element.after(doc.createTextNode('\n\n'));
  }
  const text = normalizeText(root.textContent ?? '');
  return text.split(/\s+/).length >= minWords ? text : null;
}
