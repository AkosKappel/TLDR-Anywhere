// Injected by the background on each shortcut press (D18), so it is not in the
// manifest. Summarizes the selection in the page (D15) and shows the result in
// a shadow-root popup (F04).
import { createRoot } from 'react-dom/client';
import { SummaryPopup, type PopupState } from '@/components/SummaryPopup';
import popupCss from '@/components/summary-popup.css?inline';
import { createChromeSummarizer } from '@/lib/ai/chrome-summarizer';
import type { Summarizer } from '@/lib/ai/types';
import { normalizeText } from '@/lib/extraction/normalize';

declare global {
  // Survive re-injection in the same document: the session cache is kept and
  // a new shortcut press replaces the open popup.
  var tldrEngine: Summarizer | undefined;
  var tldrClosePopup: (() => void) | undefined;
}

export default defineContentScript({
  registration: 'runtime',
  async main(ctx) {
    const selection = window.getSelection();
    const text = normalizeText(selection?.toString() ?? '');
    if (!selection || !text) {
      console.info('TLDR Anywhere: select some text, then press the shortcut.');
      return;
    }
    const rect = selection.getRangeAt(0).getBoundingClientRect();
    const anchor = { top: rect.top, bottom: rect.bottom, left: rect.left };

    globalThis.tldrClosePopup?.();
    let open = true;
    const ui = await createShadowRootUi(ctx, {
      name: 'tldr-anywhere-popup',
      position: 'inline',
      anchor: 'body',
      css: popupCss,
      onMount: (container) => createRoot(container),
      onRemove: (root) => {
        open = false;
        root?.unmount();
      },
    });
    const close = () => ui.remove();
    globalThis.tldrClosePopup = close;
    const render = (state: PopupState) => {
      if (open) {
        ui.mounted?.render(
          <SummaryPopup state={state} anchor={anchor} onClose={close} />,
        );
      }
    };
    ui.mount();
    render({ status: 'loading' });

    const engine = (globalThis.tldrEngine ??= createChromeSummarizer());
    try {
      const result = await engine.summarize({ text, mode: 'short' });
      render({ status: 'done', text: result.text });
    } catch (error) {
      console.warn('TLDR Anywhere could not summarize.', error);
      render({
        status: 'error',
        message: 'Try again, or select a shorter text.',
      });
    }
  },
});
