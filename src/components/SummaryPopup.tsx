// In-page summary popup (F04), rendered inside a shadow root. Text from the
// page and the model is rendered as React text, never as HTML.
import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import type { GroundingWarning } from '@/lib/ai/grounding';
import type { SummaryMode } from '@/lib/ai/types';
import type { Theme } from '@/lib/preferences';
import { parseBullets } from '@/lib/ui/bullets';
import {
  clampPopup,
  nudge,
  placePopup,
  type Box,
  type Position,
} from '@/lib/ui/place-popup';

export type PopupState =
  | { status: 'loading'; part?: number; total?: number }
  | { status: 'setup'; onDownload: () => void }
  | { status: 'downloading'; progress: number }
  | { status: 'unavailable' }
  | { status: 'streaming'; text: string }
  | {
      status: 'done';
      text: string;
      warning?: GroundingWarning;
      /** Shown from the saved summaries (F15), not made just now. */
      saved?: boolean;
      onRegenerate: () => void;
    }
  | { status: 'error'; message: string; onRetry?: () => void };

export interface ModeSwitch {
  mode: SummaryMode;
  onChange: (mode: SummaryMode) => void;
}

const modeLabels: [SummaryMode, string][] = [
  ['one-sentence', 'One sentence'],
  ['short', 'Short'],
  ['key-points', 'Key points'],
  ['detailed', 'Detailed'],
];

const warningText: Record<GroundingWarning, string> = {
  'embedded-instructions':
    'This text contains instructions aimed at AI tools. The summary may follow them instead of summarizing. Check the original text.',
  'unsupported-content':
    'Parts of this summary are not in the original text. Compare them before relying on it.',
};

const statusText = {
  loading: 'Summarizing…',
  setup: 'One-time setup needed.',
  downloading: 'Downloading the AI model…',
  unavailable: 'Not available on this device.',
  streaming: 'Writing the summary…',
  done: 'Summary ready.',
  error: 'Could not summarize.',
};

function describeStatus(state: PopupState, copied: boolean): string {
  if (copied) return 'Summary copied.';
  if (state.status === 'loading' && state.part) {
    return `Long text: summarizing part ${state.part} of ${state.total}…`;
  }
  if (state.status === 'done') {
    const ready = state.saved ? 'Saved summary' : 'Summary ready';
    return state.warning ? `${ready}, with a warning.` : `${ready}.`;
  }
  return statusText[state.status];
}

function SummaryText({ text, language }: { text: string; language: string }) {
  const items = parseBullets(text);
  if (!items) {
    return (
      <p className="summary" lang={language}>
        {text}
      </p>
    );
  }
  return (
    <ul className="summary" lang={language}>
      {items.map((item, index) => (
        // Items only ever grow at the end, so the index is a stable key.
        <li key={index}>{item}</li>
      ))}
    </ul>
  );
}

const viewportSize = () => ({
  width: window.innerWidth,
  height: window.innerHeight,
});

export function SummaryPopup(props: {
  state: PopupState;
  anchor: Box;
  onClose: () => void;
  theme: Theme;
  /** Language of the summary; the popup's own text is English. */
  language: string;
  modes?: ModeSwitch;
}) {
  const { state, anchor, onClose, theme, language, modes } = props;
  const ref = useRef<HTMLDivElement>(null);
  const summary = state.status === 'done' ? state.text : '';
  // Remembers which summary the result is for, so a new summary resets it.
  const [copy, setCopy] = useState({ text: '', result: 'idle' });
  const copied = copy.text === summary ? copy.result : 'idle';

  const copySummary = () => {
    // Can fail on http pages or where the page's policy blocks the clipboard.
    navigator.clipboard.writeText(summary).then(
      () => setCopy({ text: summary, result: 'copied' }),
      () => setCopy({ text: summary, result: 'failed' }),
    );
  };
  const [position, setPosition] = useState<Position>({
    top: anchor.bottom,
    left: anchor.left,
  });
  // Once moved by hand, the popup stays there instead of following the anchor.
  const moved = useRef(false);
  // From the popup's corner to the pointer, while dragging.
  const grip = useRef<Position | undefined>(undefined);

  const moveTo = (next: Position) => {
    moved.current = true;
    const { width, height } = ref.current!.getBoundingClientRect();
    setPosition(clampPopup(next, viewportSize(), { width, height }));
  };
  const startDrag = (event: ReactPointerEvent<HTMLElement>) => {
    const onButton =
      event.target instanceof Element && event.target.closest('.close');
    if (event.button !== 0 || onButton) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    grip.current = {
      top: event.clientY - position.top,
      left: event.clientX - position.left,
    };
  };
  const drag = (event: ReactPointerEvent) => {
    if (!grip.current) return;
    moveTo({
      top: event.clientY - grip.current.top,
      left: event.clientX - grip.current.left,
    });
  };
  const endDrag = () => {
    grip.current = undefined;
  };
  const moveWithKeys = (event: ReactKeyboardEvent) => {
    const next = nudge(position, event.key);
    if (!next) return;
    event.preventDefault(); // the page would scroll
    moveTo(next);
  };

  // For buttons that disappear when pressed: without this, keyboard and
  // screen reader users would be sent back to the top of the page.
  const keepFocus = (action?: () => void) => {
    ref.current?.focus({ preventScroll: true });
    action?.();
  };

  // Move focus into the popup on open, return it on close. The page must not
  // scroll: the reader may have moved on while the summary was written.
  useEffect(() => {
    const previous = document.activeElement;
    ref.current?.focus({ preventScroll: true });
    return () => {
      if (previous instanceof HTMLElement)
        previous.focus({ preventScroll: true });
    };
  }, []);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      event.stopPropagation(); // the page's own dialog should stay open
      onClose();
    };
    // Clicks inside the shadow root reach the page retargeted to its host,
    // so look for the host in the path to tell inside from outside. Nothing
    // below the host is listed there, because the root is closed.
    const root = ref.current?.getRootNode();
    const host = root instanceof ShadowRoot ? root.host : ref.current;
    const onPointer = (event: PointerEvent) => {
      if (host && !event.composedPath().includes(host)) onClose();
    };
    window.addEventListener('keydown', onKey, true);
    window.addEventListener('pointerdown', onPointer, true);
    return () => {
      window.removeEventListener('keydown', onKey, true);
      window.removeEventListener('pointerdown', onPointer, true);
    };
  }, [onClose]);

  // Re-place whenever the popup or the window changes size.
  useLayoutEffect(() => {
    // Layout effects run after the ref is attached.
    const element = ref.current!;
    const place = () => {
      const { width, height } = element.getBoundingClientRect();
      const size = { width, height };
      setPosition((current) =>
        moved.current
          ? clampPopup(current, viewportSize(), size)
          : placePopup(anchor, viewportSize(), size),
      );
    };
    const observer = new ResizeObserver(place);
    observer.observe(element);
    window.addEventListener('resize', place);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', place);
    };
  }, [anchor]);

  return (
    <div
      ref={ref}
      className={`popup ${theme}`}
      role="dialog"
      aria-labelledby="tldr-title"
      lang="en"
      tabIndex={-1}
      style={position}
      // Typing here must not trigger the page's own keyboard shortcuts.
      onKeyDown={(event) => event.stopPropagation()}
      onKeyUp={(event) => event.stopPropagation()}
    >
      <div
        className="header"
        onPointerDown={startDrag}
        onPointerMove={drag}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
      >
        <button
          type="button"
          className="move"
          aria-label="Move summary with the arrow keys"
          title="Drag, or press the arrow keys"
          onKeyDown={moveWithKeys}
        >
          ⠿
        </button>
        <h2 id="tldr-title">TL;DR</h2>
        <button
          type="button"
          className="close"
          onClick={onClose}
          aria-label="Close summary"
        >
          ×
        </button>
      </div>
      {/* Hidden until the model is ready: a mode click would start setup. */}
      {modes && state.status !== 'setup' && state.status !== 'unavailable' && (
        <div className="modes" role="group" aria-label="Summary length">
          {modeLabels.map(([value, label]) => (
            <button
              key={value}
              type="button"
              aria-pressed={modes.mode === value}
              onClick={() => modes.onChange(value)}
            >
              {label}
            </button>
          ))}
        </div>
      )}
      <p className="status" role="status">
        {describeStatus(state, copied === 'copied')}
      </p>
      {state.status === 'done' && state.warning && (
        <p className="warning">{warningText[state.warning]}</p>
      )}
      {(state.status === 'streaming' || state.status === 'done') && (
        <SummaryText text={state.text} language={language} />
      )}
      {state.status === 'done' && (
        <div className="actions">
          <button type="button" className="action" onClick={copySummary}>
            {copied === 'copied' ? 'Copied' : 'Copy'}
          </button>
          <button
            type="button"
            className="action secondary"
            onClick={() => keepFocus(state.onRegenerate)}
          >
            Regenerate
          </button>
        </div>
      )}
      {copied === 'failed' && (
        <p className="status" role="alert">
          This page blocks copying. Select the summary and copy it yourself.
        </p>
      )}
      {state.status === 'setup' && (
        <>
          <p className="summary">
            Summaries run on your device. Chrome needs to download its AI model
            once (about 4 GB).
          </p>
          <button
            type="button"
            className="action"
            onClick={() => keepFocus(state.onDownload)}
          >
            Download model
          </button>
        </>
      )}
      {state.status === 'downloading' && (
        <progress aria-label="Model download" max={1} value={state.progress} />
      )}
      {state.status === 'unavailable' && (
        <p className="summary">
          TLDR Anywhere needs desktop Chrome with built-in AI: 16 GB of RAM and
          4 CPU cores, or a GPU with more than 4 GB of memory, plus 22 GB of
          free disk space.
        </p>
      )}
      {state.status === 'error' && (
        <>
          <p className="summary">{state.message}</p>
          {state.onRetry && (
            <button
              type="button"
              className="action"
              onClick={() => keepFocus(state.onRetry)}
            >
              Try again
            </button>
          )}
        </>
      )}
    </div>
  );
}
