import { css } from 'lit';

export default [
  css`
    /*
      Functional, not visual. Dialog's styles already hide the label when it's
      hidden, and which edge a drawer is anchored to is how it looks.

      One that can be swiped leaves the browser only the touches across the
      swipe, to scroll and zoom with, so the rest are the swipe's. Content that
      scrolls along it, in an element of its own, still scrolls.
    */
    :host([swipe-direction='down']) [part~='dialog'],
    :host([swipe-direction='up']) [part~='dialog'] {
      touch-action: pan-x pinch-zoom;
    }

    :host([swipe-direction='left']) [part~='dialog'],
    :host([swipe-direction='right']) [part~='dialog'] {
      touch-action: pan-y pinch-zoom;
    }

    /* So a swipe with a mouse doesn't select text on its way. */
    :host(:state(swiping)) [part~='dialog'] {
      user-select: none;
    }
  `,
];
