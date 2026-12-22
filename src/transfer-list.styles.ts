import { css } from 'lit';
import visuallyHidden from './library/visually-hidden.js';

export default [
  css`
    /*
      Functional, not visual. A custom element is inline by default, and a
      Transfer List holds two Listboxes.
    */
    :host {
      display: block;
    }

    /*
      A hidden label still names the group, so it's hidden visually rather
      than removed.
    */

    ${visuallyHidden(":host([hide-label]) [part~='label']")}
  `,
];
