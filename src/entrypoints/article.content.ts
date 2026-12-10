// Injected by the background when the toolbar icon is clicked (D18), so it is
// not in the manifest. Summarizes the page's main article, ignoring selection.
import { extractArticle } from '@/lib/extraction/article';
import { showMessage, showSummary } from '@/lib/ui/show-summary';

export default defineContentScript({
  registration: 'runtime',
  async main(ctx) {
    // Top right of the window: place-popup keeps it inside the viewport.
    const anchor = { top: 0, bottom: 0, left: window.innerWidth };
    const text = extractArticle(document);
    if (text) {
      await showSummary(ctx, text, anchor);
    } else {
      await showMessage(
        ctx,
        'No article found on this page. Select the text you want, then right-click and choose Summarize.',
        anchor,
      );
    }
  },
});
