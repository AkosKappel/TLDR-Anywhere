// Floating TL;DR button near the selection (F02). Registered by the background
// only for sites the user allowed (D18), so it is not in the manifest.
import buttonCss from '@/components/floating-button.css?inline';
import { normalizeText } from '@/lib/extraction/normalize';
import { placePopup, type Box } from '@/lib/ui/place-popup';
import { showSummary } from '@/lib/ui/show-summary';

// Shorter selections (a double-clicked word) are not worth a summary.
const minWords = 8;

// Events from the extension's own UI, such as selecting text in the popup.
function fromOwnUi(event: Event) {
  return event
    .composedPath()
    .some(
      (node) =>
        node instanceof Element && node.localName.startsWith('tldr-anywhere-'),
    );
}

export default defineContentScript({
  registration: 'runtime',
  async main(ctx) {
    // Captured while the selection exists: clicking elsewhere collapses it.
    let captured: { text: string; anchor: Box } | undefined;

    const ui = await createShadowRootUi(ctx, {
      name: 'tldr-anywhere-button',
      position: 'inline',
      anchor: 'body',
      css: buttonCss,
      onMount: (container) => {
        const button = document.createElement('button');
        button.type = 'button';
        button.textContent = 'TL;DR';
        button.ariaLabel = 'Summarize the selected text';
        button.hidden = true;
        // Keep the selection and the page's focus where they are.
        button.addEventListener('pointerdown', (event) =>
          event.preventDefault(),
        );
        button.addEventListener('click', () => {
          hide();
          if (captured) void showSummary(ctx, captured.text, captured.anchor);
        });
        container.append(button);
        return button;
      },
    });
    ui.mount();
    const button = ui.mounted!;

    function hide() {
      button.hidden = true;
      captured = undefined;
    }

    function update() {
      const selection = window.getSelection();
      const text = normalizeText(selection?.toString() ?? '');
      if (
        !selection ||
        selection.rangeCount === 0 ||
        text.split(/\s+/).length < minWords
      ) {
        hide();
        return;
      }
      const rect = selection.getRangeAt(0).getBoundingClientRect();
      const anchor = { top: rect.top, bottom: rect.bottom, left: rect.left };
      captured = { text, anchor };
      button.hidden = false;
      const size = button.getBoundingClientRect();
      const { top, left } = placePopup(
        anchor,
        { width: window.innerWidth, height: window.innerHeight },
        { width: size.width, height: size.height },
      );
      button.style.top = `${top}px`;
      button.style.left = `${left}px`;
    }

    // After the mouse or keyboard finishes a selection, not on every change.
    const onSelectionEnd = (event: Event) => {
      if (!fromOwnUi(event)) setTimeout(update);
    };
    ctx.addEventListener(document, 'mouseup', onSelectionEnd);
    ctx.addEventListener(document, 'keyup', onSelectionEnd);
    ctx.addEventListener(document, 'selectionchange', () => {
      if (window.getSelection()?.isCollapsed) hide();
    });
    // The button is fixed-position, so it would drift from the text.
    ctx.addEventListener(window, 'scroll', hide, { capture: true });
  },
});
