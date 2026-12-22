import { css } from 'lit';
import visuallyHidden from './library/visually-hidden.js';

export default [
  css`
    /*
      Functional, not visual. A custom element is inline by default, and this
      lays its Cells out as a "<tr>" does.
    */
    :host {
      display: table-row;
    }

    /*
      Functional, not visual. The check box's Cell, in a selectable Table, is
      one of the row's columns.
    */
    [part~='selection-cell'] {
      display: table-cell;
    }

    /*
      Functional, not visual. The handle's Cell, in a reorderable Table, is
      one of the row's columns.
    */
    [part~='handle-cell'] {
      display: table-cell;
    }

    /*
      Functional, not visual. A touch on the handle drags the row rather than
      scrolling the page.
    */
    [part~='handle'] {
      touch-action: none;
    }
  `,
  css`
    /*
      Functional, not visual. A "virtual" Table lays out only the body rows in
      or near view. Important, so a "display" from a subclass or a page can't
      lay out the rest.
    */
    :host(:state(private-unrendered)) {
      display: none !important;
    }

    /*
      Functional, not visual. The row focus is in, in a "virtual" Table, or a
      Data Grid's row with its Tab stop, once it's scrolled out of view. It
      stays in the accessibility tree and keeps focus, without being seen or
      taking room. Important for the same reason.
    */
    :host(:state(private-offscreen)) {
      block-size: 1px !important;
      border-width: 0 !important;
      clip-path: inset(50%) !important;
      inline-size: 1px !important;
      margin: -1px !important;
      overflow: hidden !important;
      padding: 0 !important;
      position: absolute !important;
      white-space: nowrap !important;
    }
  `,
  css`
    /*
      Functional, not visual. A Column Header needs a name, and there's no
      select-all check box to give it one.
    */
    ${visuallyHidden("[part~='selection-label']")}
  `,
  css`
    /*
      Functional, not visual. A Column Header needs a name.
    */
    ${visuallyHidden("[part~='handle-label']")}
  `,
];
