import { css } from 'lit';

export default [
  css`
    /*
      Functional, not visual. Dialog's styles already hide the label when it's
      hidden. The stage shows one image at a time and hides the rest, and a
      press on it is Lightbox's, to swipe, pan or pinch, rather than the
      browser's to scroll or zoom the page.
    */
    [part~='stage'] {
      display: grid;
      overflow: hidden;
      position: relative;
      touch-action: none;
    }

    /*
      Each frame fills the stage, the ones either side of the current image
      a whole stage's width away, and all three move across together as it's
      swiped. The current one is panned and scaled from its middle as it's
      zoomed.
    */
    [part~='slide'] {
      display: grid;
      grid-area: 1 / 1;
      min-block-size: 0;
      min-inline-size: 0;
      place-items: center;
      transform: translateX(
          calc(var(--lightbox-offset) * 100% + var(--lightbox-swipe))
        )
        translate(var(--lightbox-x, 0), var(--lightbox-y, 0))
        scale(var(--lightbox-zoom, 1));
    }

    /* Each image fits the stage, as large as it can be without cropping it. */
    ::slotted(*) {
      max-block-size: 100%;
      max-inline-size: 100%;
      object-fit: contain;
    }

    /* So swiping with a mouse doesn't select text on its way. */
    :host(:state(dragging)) [part~='stage'] {
      user-select: none;
    }
  `,
];
