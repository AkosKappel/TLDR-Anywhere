// Summarizes text in the page (D15) and shows the result in a shadow-root
// popup (F04). Shared by every trigger: shortcut, menu, button and toolbar.
import { createRoot } from 'react-dom/client';
import type { ContentScriptContext } from 'wxt/utils/content-script-context';
import { createShadowRootUi } from 'wxt/utils/content-script-ui/shadow-root';
import {
  SummaryPopup,
  type ModeSwitch,
  type PopupState,
} from '@/components/SummaryPopup';
import popupCss from '@/components/summary-popup.css?inline';
import { createChromeSummarizer } from '@/lib/ai/chrome-summarizer';
import { describeError } from '@/lib/ai/errors';
import { checkGrounding } from '@/lib/ai/grounding';
import { chooseLanguage, unsupportedMessage } from '@/lib/ai/language';
import type { Summarizer, SummaryMode } from '@/lib/ai/types';
import type { Box } from '@/lib/ui/place-popup';
import { shadowMode } from '@/lib/ui/shadow-mode';
import { getPreferences, setPreferences } from '@/lib/preferences';
import { cacheKey, getCached, putCached } from '@/lib/summary-cache';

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
  // Registered before anything is awaited: a second trigger must be able to
  // replace this popup while it is still opening.
  let remove: (() => void) | undefined;
  const close = () => {
    open = false;
    controller.abort();
    remove?.();
  };
  globalThis.tldrClosePopup = close;
  const preferences = await getPreferences();
  const ui = await createShadowRootUi(ctx, {
    name: 'tldr-anywhere-popup',
    mode: shadowMode,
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
  remove = () => ui.remove();
  if (open) ui.mount();
  const render = (state: PopupState, language = 'en', modes?: ModeSwitch) => {
    if (!open) return;
    ui.mounted?.render(
      <SummaryPopup
        state={state}
        anchor={anchor}
        onClose={close}
        theme={preferences.theme}
        language={language}
        modes={modes}
      />,
    );
  };
  return {
    render,
    preferences,
    signal: controller.signal,
    isOpen: () => open,
  };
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
  const popup = await openPopup(ctx, anchor);
  // Detection is local (Chrome's CLD) and needs no permission.
  const choice = await Promise.resolve(text)
    .then((sample) => browser.i18n.detectLanguage(sample))
    .then(chooseLanguage)
    .catch(() => ({ language: 'en' }));
  if ('unsupported' in choice) {
    popup.render({
      status: 'error',
      message: unsupportedMessage(choice.unsupported),
    });
    return;
  }
  const { language } = choice;
  let mode = popup.preferences.mode;
  // A private window leaves nothing on disk: no summary and no chosen mode.
  const isPrivate = browser.extension.inIncognitoContext;
  // Switching mode cancels the running summary and starts a new one.
  let current: AbortController | undefined;
  const onChange = (next: SummaryMode) => {
    if (next === mode) return;
    mode = next;
    // Remembered for the next popup; failing to save is not worth an error.
    if (!isPrivate) setPreferences({ mode }).catch(() => {});
    // Before the first run, the availability check below starts the new mode.
    if (current) void run();
    else render({ status: 'loading' });
  };
  const render = (state: PopupState) =>
    popup.render(state, language, { mode, onChange });
  render({ status: 'loading' });

  const engine = (globalThis.tldrEngine ??= createChromeSummarizer());
  // Regenerate passes fresh: it skips the saved summary and replaces it.
  const run = async (fresh = false) => {
    current?.abort();
    const controller = new AbortController();
    current = controller;
    // A cancelled or replaced run must not overwrite the newer one.
    const stale = () => current !== controller || !popup.isOpen();
    const show = (state: PopupState) => {
      if (!stale()) render(state);
    };
    show({ status: 'loading' });
    const done = (summary: string, fromCache = false) =>
      show({
        status: 'done',
        text: summary,
        saved: fromCache,
        warning: checkGrounding(text, summary, language),
        onRegenerate: () => void run(true),
      });
    // A cache failure only means summarizing again.
    const key =
      popup.preferences.cache && !isPrivate
        ? await cacheKey(text, mode, language).catch(() => undefined)
        : undefined;
    const saved =
      key && !fresh ? await getCached(key).catch(() => undefined) : undefined;
    if (saved !== undefined) {
      done(saved, true);
      return;
    }
    try {
      const result = await engine.summarize(
        { text, mode, language },
        {
          signal: AbortSignal.any([popup.signal, controller.signal]),
          fresh,
          onDownloadProgress: (progress) =>
            show(
              progress < 1
                ? { status: 'downloading', progress }
                : { status: 'loading' },
            ),
          onText: (soFar) => show({ status: 'streaming', text: soFar }),
          onPart: (part, total) => show({ status: 'loading', part, total }),
        },
      );
      // Read again: turning the setting off deletes the saved summaries, and
      // an open popup must not add one afterwards.
      if (key && (await getPreferences().catch(() => undefined))?.cache) {
        putCached(key, result.text).catch(() => {});
      }
      done(result.text);
    } catch (error) {
      if (stale()) return;
      // Name and message as text: the extension error page prints a
      // DOMException as "[object DOMException]".
      const detail =
        error instanceof Error ? `${error.name}: ${error.message}` : error;
      console.warn('TLDR Anywhere could not summarize.', detail);
      const { message, canRetry } = describeError(error);
      show({
        status: 'error',
        message,
        onRetry: canRetry ? () => void run() : undefined,
      });
    }
  };

  const availability = await engine
    .availability(language)
    .catch(() => 'unavailable' as const);
  if (!popup.isOpen()) return;
  if (availability === 'unavailable' && !window.isSecureContext) {
    // Chrome hides the API from http pages; the device itself may be fine.
    popup.render({
      status: 'error',
      message:
        'Chrome offers its on-device AI only on secure (https) pages, and this page is not one. Try the https version of the page.',
    });
  } else if (availability === 'unavailable') {
    render({ status: 'unavailable' });
  } else if (availability === 'setup-required') {
    // Starting the download needs a user gesture: the button click.
    render({ status: 'setup', onDownload: () => void run() });
  } else {
    await run();
  }
}
