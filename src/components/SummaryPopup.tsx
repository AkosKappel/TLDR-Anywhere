// In-page summary popup (F04), rendered inside a shadow root. Text from the
// page and the model is rendered as React text, never as HTML.
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { GroundingWarning } from '@/lib/ai/grounding';
import type { SummaryMode } from '@/lib/ai/types';
import type { Theme } from '@/lib/preferences';
import { placePopup, type Box } from '@/lib/ui/place-popup';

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
    'Parts of this summary are not in the selected text. Check the original text.',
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

export function SummaryPopup(props: {
  state: PopupState;
  anchor: Box;
  onClose: () => void;
  theme: Theme;
  modes?: ModeSwitch;
}) {
  const { state, anchor, onClose, theme, modes } = props;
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
  const [position, setPosition] = useState({
    top: anchor.bottom,
    left: anchor.left,
  });

  // Move focus into the popup on open, return it on close.
  useEffect(() => {
    const previous = document.activeElement;
    ref.current?.focus();
    return () => {
      if (previous instanceof HTMLElement) previous.focus();
    };
  }, []);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    // Clicks inside the shadow root reach the page retargeted to its host,
    // so check the composed path to tell inside from outside.
    const onPointer = (event: PointerEvent) => {
      if (ref.current && !event.composedPath().includes(ref.current)) onClose();
    };
    window.addEventListener('keydown', onKey, true);
    window.addEventListener('pointerdown', onPointer, true);
    return () => {
      window.removeEventListener('keydown', onKey, true);
      window.removeEventListener('pointerdown', onPointer, true);
    };
  }, [onClose]);

  // Re-place whenever the popup's size changes (loading text to summary).
  useLayoutEffect(() => {
    // Layout effects run after the ref is attached.
    const element = ref.current!;
    const observer = new ResizeObserver(() => {
      const box = element.getBoundingClientRect();
      setPosition(
        placePopup(
          anchor,
          { width: window.innerWidth, height: window.innerHeight },
          { width: box.width, height: box.height },
        ),
      );
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, [anchor]);

  return (
    <div
      ref={ref}
      className={`popup ${theme}`}
      role="dialog"
      aria-labelledby="tldr-title"
      tabIndex={-1}
      style={position}
    >
      <div className="header">
        <h2 id="tldr-title">TL;DR</h2>
        <button type="button" onClick={onClose} aria-label="Close summary">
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
        {state.status === 'done' && state.warning
          ? 'Summary ready, with a warning.'
          : state.status === 'loading' && state.part
            ? `Long text: summarizing part ${state.part} of ${state.total}…`
            : statusText[state.status]}
      </p>
      {state.status === 'done' && state.warning && (
        <p className="warning">{warningText[state.warning]}</p>
      )}
      {(state.status === 'streaming' || state.status === 'done') && (
        <p className="summary">{state.text}</p>
      )}
      {state.status === 'done' && (
        <div className="actions">
          <button type="button" className="action" onClick={copySummary}>
            {copied === 'copied' ? 'Copied' : 'Copy'}
          </button>
          <button
            type="button"
            className="action secondary"
            onClick={state.onRegenerate}
          >
            Regenerate
          </button>
        </div>
      )}
      {copied === 'failed' && (
        <p className="status" role="alert">
          This page blocks copying. Select the summary and press Ctrl+C.
        </p>
      )}
      {state.status === 'setup' && (
        <>
          <p className="summary">
            Summaries run on your device. Chrome needs to download its AI model
            once (about 4 GB).
          </p>
          <button type="button" className="action" onClick={state.onDownload}>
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
            <button type="button" className="action" onClick={state.onRetry}>
              Try again
            </button>
          )}
        </>
      )}
    </div>
  );
}
