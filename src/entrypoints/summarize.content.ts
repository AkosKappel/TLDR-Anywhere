// Injected by the background for the shortcut, the menu item and the
// floating button (D18), so it is not in the manifest. Summarizes the current selection.
import { normalizeText } from '@/lib/extraction/normalize';
import { showMessage, showSummary } from '@/lib/ui/show-summary';
import { selectionAnchor } from '@/lib/ui/selection-anchor';

export default defineContentScript({
  registration: 'runtime',
  async main(ctx) {
    const selection = window.getSelection();
    const text = normalizeText(selection?.toString() ?? '');
    if (!selection || !text) {
      // For example text inside a page's own closed component.
      await showMessage(
        ctx,
        'The selected text could not be read. Try selecting it again.',
        { top: 0, bottom: 0, left: window.innerWidth },
      );
      return;
    }
    await showSummary(ctx, text, selectionAnchor(selection));
  },
});
