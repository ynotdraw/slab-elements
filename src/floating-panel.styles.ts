import { css } from 'lit';

export default [
  css`
    /*
    Functional, not visual. Dialog's styles already hide the label when it's
    hidden. It's fixed to the viewport, as "x" and "y" are measured from
    it, and its size is its border box, as "width" and "height" are.
    Where it is and how big are inline styles once it's moved or resized.
  */
    [part~='dialog'] {
      box-sizing: border-box;
      position: fixed;
    }

    /*
    A press on the label or a handle is the panel's, so a touchscreen
    doesn't scroll the page with it.
  */
    [part~='label'],
    [part~='move-handle'],
    [part~='resize-handle'] {
      touch-action: none;
    }

    /* So moving it with a mouse doesn't select text on its way. */
    :host(:state(moving)) [part~='dialog'],
    :host(:state(resizing)) [part~='dialog'] {
      user-select: none;
    }
  `,
];
