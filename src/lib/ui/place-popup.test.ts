import { describe, expect, it } from 'vitest';
import { clampPopup, nudge, placePopup } from './place-popup';

const viewport = { width: 1000, height: 800 };
const popup = { width: 400, height: 200 };

describe('placePopup', () => {
  it('goes below the selection when it fits', () => {
    expect(
      placePopup({ top: 100, bottom: 120, left: 50 }, viewport, popup),
    ).toEqual({
      top: 128,
      left: 50,
    });
  });

  it('goes above the selection near the bottom of the viewport', () => {
    expect(
      placePopup({ top: 700, bottom: 720, left: 50 }, viewport, popup),
    ).toEqual({
      top: 492,
      left: 50,
    });
  });

  it('stays inside the viewport horizontally', () => {
    expect(
      placePopup({ top: 100, bottom: 120, left: 900 }, viewport, popup).left,
    ).toBe(592);
    expect(
      placePopup({ top: 100, bottom: 120, left: -30 }, viewport, popup).left,
    ).toBe(8);
  });

  it('clamps vertically when neither side fits', () => {
    const tall = { width: 400, height: 700 };
    expect(
      placePopup({ top: 300, bottom: 320, left: 50 }, viewport, tall).top,
    ).toBe(92);
  });
});

describe('moving the popup', () => {
  it('keeps a dragged popup inside the viewport', () => {
    expect(clampPopup({ top: 300, left: 200 }, viewport, popup)).toEqual({
      top: 300,
      left: 200,
    });
    expect(clampPopup({ top: -50, left: 5000 }, viewport, popup)).toEqual({
      top: 8,
      left: 592,
    });
  });

  it('moves with the arrow keys only', () => {
    const start = { top: 100, left: 100 };
    expect(nudge(start, 'ArrowUp')).toEqual({ top: 76, left: 100 });
    expect(nudge(start, 'ArrowRight')).toEqual({ top: 100, left: 124 });
    expect(nudge(start, 'Enter')).toBeUndefined();
  });
});
