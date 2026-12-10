import { css } from 'lit';
import visuallyHidden from './library/visually-hidden.js';

export default [
  css`
    :host {
      /* How wide the ink is, in pixels. Its color is the pad's color. */
      --signature-pad-ink-width: 2px;
    }
  `,
  css`
    /*
      Functional, not visual. A hidden label still names the pad, so it's
      hidden visually rather than removed.
    */
    ${visuallyHidden(":host([hide-label]) [part~='label']")}
  `,
  css`
    /*
      Functional, not visual. The canvas fills the pad, whatever size it's
      given, and is drawn at that size. It's absolutely positioned, inline,
      since otherwise its own size of 300 by 150 pixels would size the pad.
    */
    [part~='pad'] {
      position: relative;

      /*
        So a stroke draws rather than scrolling the page or selecting text.
      */
      touch-action: none;
      user-select: none;
    }
  `,
];
