// Where the fixed-position popup goes: below the selection if it fits, else
// above it, always inside the viewport with a small margin.
export interface Box {
  top: number;
  left: number;
  bottom: number;
}

export interface Position {
  top: number;
  left: number;
}

export interface Size {
  width: number;
  height: number;
}

const margin = 8;
/** One arrow key press on the move button. */
const step = 24;

/** The nearest position that keeps the popup inside the viewport. */
export function clampPopup(
  { top, left }: Position,
  viewport: Size,
  popup: Size,
): Position {
  return {
    top: Math.max(
      margin,
      Math.min(top, viewport.height - popup.height - margin),
    ),
    left: Math.max(
      margin,
      Math.min(left, viewport.width - popup.width - margin),
    ),
  };
}

/** Where an arrow key moves the popup, undefined for every other key. */
export function nudge(
  { top, left }: Position,
  key: string,
): Position | undefined {
  switch (key) {
    case 'ArrowUp':
      return { top: top - step, left };
    case 'ArrowDown':
      return { top: top + step, left };
    case 'ArrowLeft':
      return { top, left: left - step };
    case 'ArrowRight':
      return { top, left: left + step };
    default:
      return undefined;
  }
}

export function placePopup(
  selection: Box,
  viewport: Size,
  popup: Size,
): Position {
  const below = selection.bottom + margin;
  const above = selection.top - margin - popup.height;
  const top =
    below + popup.height <= viewport.height - margin || above < margin
      ? below
      : above;
  return clampPopup({ top, left: selection.left }, viewport, popup);
}
