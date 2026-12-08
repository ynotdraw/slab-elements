import { css } from 'lit';
import visuallyHidden from './library/visually-hidden.js';

export default [
  css`
    /*
      Functional, not visual. A hidden label still names the swatches, so
      it's hidden visually rather than removed.
    */
    ${visuallyHidden(":host([hide-label]) [part~='label']")}
  `,
  css`
    /*
      Functional, not visual. A swatch is its color. Forced colors would
      replace it with the user's background, so every swatch would look
      alike, and it's kept.
    */
    [part~='swatch'] {
      background-color: var(--color-swatch-picker-swatch);
      forced-color-adjust: none;
    }
  `,
];
