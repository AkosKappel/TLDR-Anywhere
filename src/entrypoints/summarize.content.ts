// Injected by the background on each shortcut press or menu click (D18), so it
// is not in the manifest. Summarizes the current selection.
import { normalizeText } from '@/lib/extraction/normalize';
import { showSummary } from '@/lib/ui/show-summary';

export default defineContentScript({
  registration: 'runtime',
  async main(ctx) {
    const selection = window.getSelection();
    const text = normalizeText(selection?.toString() ?? '');
    if (!selection || !text) {
      console.info('TLDR Anywhere: select some text, then try again.');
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
