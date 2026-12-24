import type { Locator } from '@playwright/test';

/**
 * Presses, drags and lifts a second finger over an element while the mouse is
 * dragging it, `x` and `y` pixels into the viewport. Playwright's own touches
 * can't overlap its mouse, so the events are dispatched.
 */
export default async function secondFinger(
  locator: Locator,
  x: number,
  y: number,
) {
  await locator.evaluate(
    (element, { x, y }) => {
      for (const type of [
        'pointerdown',
        'pointermove',
        'lostpointercapture',
      ] as const) {
        element.dispatchEvent(
          new PointerEvent(type, {
            bubbles: true,
            clientX: x,
            clientY: y,
            composed: true,
            pointerId: 1234,
            pointerType: 'touch',
          }),
        );
      }
    },
    { x, y },
  );
}
