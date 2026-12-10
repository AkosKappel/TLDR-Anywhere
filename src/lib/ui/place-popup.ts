// Where the fixed-position popup goes: below the selection if it fits, else
// above it, always inside the viewport with a small margin.
export interface Box {
  top: number;
  left: number;
  bottom: number;
}

const margin = 8;

export function placePopup(
  selection: Box,
  viewport: { width: number; height: number },
  popup: { width: number; height: number },
): { top: number; left: number } {
  const below = selection.bottom + margin;
  const above = selection.top - margin - popup.height;
  const top =
    below + popup.height <= viewport.height - margin || above < margin
      ? below
      : above;
  const maxLeft = viewport.width - popup.width - margin;
  return {
    top: Math.max(
      margin,
      Math.min(top, viewport.height - popup.height - margin),
    ),
    left: Math.max(margin, Math.min(selection.left, maxLeft)),
  };
}
