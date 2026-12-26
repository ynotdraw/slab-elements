import { css } from 'lit';
import visuallyHidden from './library/visually-hidden.js';

export default [
  css`
    /*
      Functional, not visual. A custom element is inline by default, and a
      \`<details>\` is a block. Left inline, the host would wrap a block box
      and misreport its own size to anything measuring it.

      The hidden text is "label", for assistive technology, when an icon is
      slotted without any.
    */
    :host {
      display: block;
    }

    ${visuallyHidden("[data-test='label-name']")}
  `,
];
