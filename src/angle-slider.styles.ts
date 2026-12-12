import { css } from 'lit';
import visuallyHidden from './library/visually-hidden.js';

export default [
  css`
    /*
      Functional, not visual. A hidden label still names the dial, so it's
      hidden visually rather than removed.
    */
    ${visuallyHidden(":host([hide-label]) [part~='label']")}
  `,
  css`
    /*
      Functional, not visual. The thumb's range input is what's focused and
      what screenreaders read, while the thumb is what's seen and dragged.
    */
    ${visuallyHidden("input[type='range']")}
  `,
  css`
    /*
      Functional, not visual. The dial is as tall as it's wide, so its angles
      are where they look to be, with the value text in its center and the
      needle over it.
    */
    [part~='dial'] {
      aspect-ratio: 1;
      display: grid;

      /*
        So a touch drags the thumb rather than scrolling the page.
      */
      touch-action: none;
    }

    [part~='value-text'],
    [part~='needle'] {
      grid-area: 1 / 1;
    }

    [part~='value-text'] {
      place-self: center;
    }
  `,
  css`
    /*
      Functional, not visual. The needle covers the dial and turns to the
      angle around its center, clockwise from the top, so the thumb at its top
      goes around the dial's edge. It isn't flipped right-to-left, since a
      circle has no start or end.
    */
    [part~='needle'] {
      align-items: start;
      display: grid;
      justify-items: center;
      place-self: stretch;
      rotate: calc(var(--angle-slider-value) * 1deg);
    }

    [part~='thumb'] {
      /*
        Set on the thumb as well because it can hang over the dial, and a
        touch on the overhang should drag it too.
      */
      touch-action: none;
    }
  `,
];
