import { css } from 'lit';
import visuallyHidden from './library/visually-hidden.js';

export default [
  css`
    /*
      Functional, not visual. A hidden label still names the area, so it's
      hidden visually rather than removed.
    */
    ${visuallyHidden(":host([hide-label]) [part~='label']")}
  `,
  css`
    /*
      Functional, not visual. The thumb's range inputs are what's focused and
      what screenreaders read, while the thumb is what's seen and dragged.
    */
    ${visuallyHidden("input[type='range']")}
  `,
  css`
    /*
      Functional, not visual. The area is the hue from white to fully
      saturated, darkening toward black. Without it, there's nothing to pick
      from. Saturation runs from the inline start, so it's flipped
      right-to-left, as the thumb is.
    */
    [part~='area'] {
      background:
        linear-gradient(to top, #000, transparent),
        linear-gradient(to right, #fff, hsl(var(--color-area-hue) 100% 50%));

      /*
        So a touch drags the thumb rather than scrolling the page. Forced
        colors would replace the colors being picked from with the user's
        background, so they're kept.
      */
      forced-color-adjust: none;
      position: relative;
      touch-action: none;
    }

    :host(:dir(rtl)) [part~='area'] {
      background:
        linear-gradient(to top, #000, transparent),
        linear-gradient(to left, #fff, hsl(var(--color-area-hue) 100% 50%));
    }
  `,
  css`
    /*
      Functional, not visual. The thumb is centered on its value.
    */
    [part~='thumb'] {
      position: absolute;

      /*
        Set on the thumb as well because it hangs over the area's edges, and a touch
        on the overhang should drag it too.
      */
      touch-action: none;
      translate: -50% -50%;
    }

    :host(:dir(rtl)) [part~='thumb'] {
      translate: 50% -50%;
    }
  `,
];
