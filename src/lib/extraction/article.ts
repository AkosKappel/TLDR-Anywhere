// Finds the main article of a page with Readability (F07). Readability edits
// the document it parses, so it gets a clone and the page stays untouched.
import { Readability } from '@mozilla/readability';
import { hasWords, normalizeText } from './normalize';

// Below this, the "article" is usually a menu or a cookie banner.
const minWords = 50;
// Reference lists, citation marks, edit links and link boxes: mostly Wikipedia
// and academic pages, where they are a large share of the text and add nothing
// to a summary.
const noise = [
  'ol.references',
  '.reflist',
  '.refbegin',
  'sup.reference',
  '.navbox',
  '.mw-editsection',
  '[role="doc-bibliography"]',
  '[role="doc-endnotes"]',
].join(', ');
const blocks =
  'p, li, dt, dd, h1, h2, h3, h4, h5, h6, blockquote, pre, figcaption, th, td, br';

/** The article's text, or null when no article can be reliably extracted. */
export function extractArticle(doc: Document): string | null {
  const clone = doc.cloneNode(true);
  if (!(clone instanceof Document)) return null;
  for (const element of clone.querySelectorAll(noise)) element.remove();
  const article = new Readability(clone, {
    serializer: (node) => node,
  }).parse();
  const root = article?.content;
  if (!(root instanceof Element)) return null;
  // textContent runs "</p><p>" together: mark both ends of each block
  // as paragraph breaks. Loose text can come right before a block.
  for (const element of root.querySelectorAll(blocks)) {
    element.before('\n\n');
    element.after('\n\n');
  }
  const text = normalizeText(root.textContent ?? '');
  if (!hasWords(text, minWords)) return null;
  // Readability removes the headline from the text, but it often holds the
  // point of the page, such as the question in a forum post.
  const title = normalizeText(article?.title ?? '');
  return !title || text.startsWith(title) ? text : `${title}\n\n${text}`;
}
