import { css } from 'lit';
import visuallyHidden from './library/visually-hidden.js';

export default [
  css`
    /*
      Functional, not visual. A hidden label still names the slider, so it's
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
      Functional, not visual. The track runs through the channel's colors.
      Without them, there's nothing to pick from. It runs from the inline
      start, so it's flipped right-to-left, as its thumb is.
    */
    [part~='track'] {
      background: linear-gradient(to right, var(--color-slider-stops));

      /*
        So a touch drags the thumb rather than scrolling the page. Forced
        colors would replace the colors being picked from with the user's
        background, so they're kept.
      */
      forced-color-adjust: none;
      position: relative;
      touch-action: none;
    }

    :host(:dir(rtl)) [part~='track'] {
      background: linear-gradient(to left, var(--color-slider-stops));
    }
  `,
  css`
    /*
      Functional, not visual. The thumb is centered on its value, along the
      track and across it.
    */
    [part~='thumb'] {
      inset-block-start: 50%;
      position: absolute;

      /*
        Set on the thumb as well because it hangs over the track, and a touch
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
