// Injected by the background for the shortcut, the menu item and the
// floating button (D18), so it is not in the manifest. Summarizes the current selection.
import { normalizeText } from '@/lib/extraction/normalize';
import { showMessage, showSummary } from '@/lib/ui/show-summary';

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
    const rect = selection.getRangeAt(0).getBoundingClientRect();
    await showSummary(ctx, text, {
      top: rect.top,
      bottom: rect.bottom,
      left: rect.left,
    });
  },
});
