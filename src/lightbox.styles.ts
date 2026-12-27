import { css } from 'lit';

export default [
  css`
    /*
      Functional, not visual. Dialog's styles already hide the label when it's
      hidden. The images are one after another, each as wide as the stage, in
      a scroll snap container, so swiping and scrolling move between them and
      land each one in place, as Carousel's slides do.
    */
    [part~='stage'] {
      display: grid;
      grid-auto-columns: 100%;
      grid-auto-flow: column;
      grid-template-rows: minmax(0, 1fr);
      overflow-x: auto;
      overscroll-behavior-x: contain;
      scroll-snap-type: x mandatory;
      scrollbar-width: none;
    }

    /*
      Previous, Next and the arrow keys scroll smoothly unless the user
      prefers reduced motion.
    */
    @media (prefers-reduced-motion: no-preference) {
      [part~='stage'] {
        scroll-behavior: smooth;
      }
    }

    /*
      While zoomed, a drag pans the image rather than scrolling to the next
      one.
    */
    :host(:state(zoomed)) [part~='stage'] {
      overflow-x: hidden;
    }

    /*
      "always", so a swipe moves one image rather than flinging past several.
      Each frame hides what of its zoomed image is outside it. Its row and
      column are its own size, not its image's, so an image with a height
      larger than the frame is fitted to it rather than overflowing it. A
      horizontal swipe is the browser's, to scroll, and a pinch and a double tap
      are Lightbox's.
    */
    [part~='slide'] {
      display: grid;
      grid-template: minmax(0, 1fr) / minmax(0, 1fr);
      min-block-size: 0;
      min-inline-size: 0;
      overflow: hidden;
      scroll-snap-align: start;
      scroll-snap-stop: always;
      touch-action: pan-x;
    }

    :host(:state(zoomed)) [part~='slide'] {
      touch-action: none;
    }

    /*
      A slide that isn't zoomed scrolls in its frame when it's larger than it,
      and every gesture on it is the browser's. The focus outline is inside the
      frame, since the stage would clip it.
    */
    [part~='scrollable'] {
      outline-offset: -3px;
      overflow: auto;
      touch-action: auto;
    }

    /*
      Fills its frame, and is panned and scaled from its middle as the
      current image is zoomed.
    */
    [part~='image'] {
      display: grid;
      grid-template: minmax(0, 1fr) / minmax(0, 1fr);
      min-block-size: 0;
      min-inline-size: 0;
      place-items: safe center;
      transform: translate(var(--lightbox-x, 0), var(--lightbox-y, 0))
        scale(var(--lightbox-zoom, 1));
    }

    /*
      Each image fits its frame, as large as it can be without cropping it,
      in the middle.
    */
    ::slotted(*) {
      max-block-size: 100%;
      max-inline-size: 100%;
      object-fit: contain;
    }

    /*
      One that isn't zoomed is as tall as it is, to scroll, unless it's media,
      which fits.
    */
    ::slotted(
      [data-zoom='none']:not(
        audio,
        canvas,
        embed,
        iframe,
        img,
        object,
        picture,
        svg,
        video
      )
    ) {
      max-block-size: none;
    }

    /* So panning with a mouse doesn't select text on its way. */
    :host(:state(dragging)) [part~='stage'] {
      user-select: none;
    }
  `,
];
