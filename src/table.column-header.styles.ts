import { css } from 'lit';
import visuallyHidden from './library/visually-hidden.js';

export default [
  css`
    /*
      Functional, not visual. A custom element is inline by default, and this
      lays it out as a "<th>" does.
    */
    :host {
      display: table-cell;
    }

    /*
      Functional, not visual. The resizer sits on the column's end edge, the
      line between it and the next column, which is what's dragged.
    */
    :host(:state(resizable)) {
      position: relative;
    }

    /*
      So a touch on the resizer drags it rather than scrolling the page.
      Safari on iOS needs "touchstart" canceled as well, which Column Header
      does.
    */
    [part~='resizer'] {
      inset-block: 0;
      inset-inline-end: 0;
      position: absolute;
      touch-action: none;
    }
  `,
  css`
    /*
      Functional, not visual. The resizer's range input is what's focused and
      what screenreaders read, while the resizer is what's seen and dragged.
      Positioned in the resizer, so focusing it never scrolls to somewhere
      else.
    */
    ${visuallyHidden('input')}
  `,
];
