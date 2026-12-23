import type { Box } from './place-popup';

/**
 * Where the selection is on screen. Text selected inside a text box has an
 * empty range next to the box, so the focused element is used instead.
 */
export function selectionAnchor(selection: Selection): Box {
  let rect =
    selection.rangeCount > 0
      ? selection.getRangeAt(0).getBoundingClientRect()
      : undefined;
  if (!rect || (rect.width === 0 && rect.height === 0)) {
    rect = (document.activeElement ?? document.body).getBoundingClientRect();
  }
  return { top: rect.top, bottom: rect.bottom, left: rect.left };
}
