// In-page summary popup (F04), rendered inside a shadow root. Text from the
// page and the model is rendered as React text, never as HTML.
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { placePopup, type Box } from '@/lib/ui/place-popup';

export type PopupState =
  | { status: 'loading' }
  | { status: 'done'; text: string }
  | { status: 'error'; message: string };

const statusText = {
  loading: 'Summarizing the selected text…',
  done: 'Summary ready.',
  error: 'Could not summarize.',
};

export function SummaryPopup(props: {
  state: PopupState;
  anchor: Box;
  onClose: () => void;
}) {
  const { state, anchor, onClose } = props;
  const ref = useRef<HTMLDivElement>(null);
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
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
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
      className="popup"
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
      <p className="status" role="status">
        {statusText[state.status]}
      </p>
      {state.status === 'done' && <p className="summary">{state.text}</p>}
      {state.status === 'error' && <p className="summary">{state.message}</p>}
    </div>
  );
}
