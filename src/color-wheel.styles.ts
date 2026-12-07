import { css } from 'lit';
import visuallyHidden from './library/visually-hidden.js';

export default [
  css`
    :host {
      /* How thick the ring of hues is, from its outer edge in. The thumb is centered on the ring. */
      --color-wheel-thickness: 1.5rem;
    }
  `,
  css`
    /*
      Functional, not visual. A hidden label still names the wheel, so it's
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
      Functional, not visual. The track is a ring of every hue, with red at
      the top. Without it, there's nothing to pick from. It isn't flipped
      right-to-left, since a wheel has no start or end.
    */
    [part~='wheel'] {
      aspect-ratio: 1;
      position: relative;

      /*
        So a touch drags the thumb rather than scrolling the page.
      */
      touch-action: none;
    }

    [part~='track'] {
      background: conic-gradient(#f00, #ff0, #0f0, #0ff, #00f, #f0f, #f00);
      border-radius: 50%;
      inset: 0;
      mask: radial-gradient(
        farthest-side,
        transparent calc(100% - var(--color-wheel-thickness)),
        #000 calc(100% - var(--color-wheel-thickness) + 0.5px)
      );
      position: absolute;

      /*
        Forced colors would replace the hues being picked from with the
        user's background, so they're kept.
      */
      forced-color-adjust: none;
    }
  `,
  css`
    /*
      Functional, not visual. The thumb is centered on the ring, at its hue's
      angle clockwise from the top.
    */
    [part~='thumb'] {
      --private-radius: calc(50% - var(--color-wheel-thickness) / 2);

      inset-block-start: calc(
        50% - var(--private-radius) * cos(var(--color-wheel-hue) * 1deg)
      );
      inset-inline-start: calc(
        50% + var(--private-radius) * sin(var(--color-wheel-hue) * 1deg)
      );
      position: absolute;

      /*
        Set on the thumb as well because it hangs over the ring, and a touch
        on the overhang should drag it too.
      */
      touch-action: none;
      translate: -50% -50%;
    }

    /*
      The wheel isn't flipped right-to-left, so the thumb is placed from the
      right there, where the inline start is, to land in the same place.
    */
    :host(:dir(rtl)) [part~='thumb'] {
      inset-inline-start: calc(
        50% - var(--private-radius) * sin(var(--color-wheel-hue) * 1deg)
      );
      translate: 50% -50%;
    }
  `,
];
