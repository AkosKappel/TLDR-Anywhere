// Summarizes text in the page (D15) and shows the result in a shadow-root
// popup (F04). Shared by every trigger: shortcut, menu, button and toolbar.
import { createRoot } from 'react-dom/client';
import type { ContentScriptContext } from 'wxt/utils/content-script-context';
import { createShadowRootUi } from 'wxt/utils/content-script-ui/shadow-root';
import { SummaryPopup, type PopupState } from '@/components/SummaryPopup';
import popupCss from '@/components/summary-popup.css?inline';
import { createChromeSummarizer } from '@/lib/ai/chrome-summarizer';
import { describeError } from '@/lib/ai/errors';
import { checkGrounding } from '@/lib/ai/grounding';
import type { Summarizer } from '@/lib/ai/types';
import type { Box } from '@/lib/ui/place-popup';

declare global {
  // Shared by every content script of the extension in this document: the
  // session cache is kept and a new request replaces the open popup.
  var tldrEngine: Summarizer | undefined;
  var tldrClosePopup: (() => void) | undefined;
}

async function openPopup(ctx: ContentScriptContext, anchor: Box) {
  globalThis.tldrClosePopup?.();
  let open = true;
  // Closing the popup cancels the request (and a model download in progress).
  const controller = new AbortController();
  const ui = await createShadowRootUi(ctx, {
    name: 'tldr-anywhere-popup',
    position: 'inline',
    anchor: 'body',
    css: popupCss,
    onMount: (container) => createRoot(container),
    onRemove: (root) => {
      open = false;
      controller.abort();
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
  return { render, signal: controller.signal, isOpen: () => open };
}

/** Shows a message instead of a summary, such as "no article found". */
export async function showMessage(
  ctx: ContentScriptContext,
  message: string,
  anchor: Box,
): Promise<void> {
  const { render } = await openPopup(ctx, anchor);
  render({ status: 'error', message });
}

export async function showSummary(
  ctx: ContentScriptContext,
  text: string,
  anchor: Box,
): Promise<void> {
  const { render, signal, isOpen } = await openPopup(ctx, anchor);
  render({ status: 'loading' });

  const engine = (globalThis.tldrEngine ??= createChromeSummarizer());
  const run = async () => {
    render({ status: 'loading' });
    try {
      const result = await engine.summarize(
        { text, mode: 'short' },
        {
          signal,
          onDownloadProgress: (progress) =>
            render(
              progress < 1
                ? { status: 'downloading', progress }
                : { status: 'loading' },
            ),
          onText: (soFar) => render({ status: 'streaming', text: soFar }),
        },
      );
      render({
        status: 'done',
        text: result.text,
        warning: checkGrounding(text, result.text),
      });
    } catch (error) {
      if (!isOpen()) return;
      // Name and message as text: the extension error page prints a
      // DOMException as "[object DOMException]".
      const detail =
        error instanceof Error ? `${error.name}: ${error.message}` : error;
      console.warn('TLDR Anywhere could not summarize.', detail);
      const { message, canRetry } = describeError(error);
      render({
        status: 'error',
        message,
        onRetry: canRetry ? () => void run() : undefined,
      });
    }
  };

  const availability = await engine
    .availability()
    .catch(() => 'unavailable' as const);
  if (availability === 'unavailable') {
    render({ status: 'unavailable' });
  } else if (availability === 'setup-required') {
    // Starting the download needs a user gesture: the button click.
    render({ status: 'setup', onDownload: () => void run() });
  } else {
    await run();
  }
}
