import { css } from 'lit';
import visuallyHidden from './library/visually-hidden.js';

export default [
  css`
    /*
      Functional, not visual. A hidden label still names the field and the
      select, so it's hidden visually rather than removed.
    */
    ${visuallyHidden(":host([hide-label]) [part~='label']")}
  `,
  css`
    /*
      As wide as the current time zone rather than the longest, so it doesn't
      change width as the others are rendered. A width of your own wins.
    */
    :host(:not([time-zones])) [part~='time-zone'],
    :host([time-zones='']) [part~='time-zone'] {
      field-sizing: content;
    }
  `,
];
