import { css } from 'lit';

export default [
  css`
    /*
      Functional, not visual. A custom element is inline by default, and a row
      is a block: its Grid List scrolls the focused one into view, and an
      inline box with nothing in it has nothing to scroll to or click.
    */
    :host {
      display: block;
    }
  `,
  css`
    /*
      Functional, not visual. A "virtual" Grid List lays out only the rows in
      or near view. Important, so a "display" from a subclass or a page can't
      lay out the rest.
    */
    :host(:state(private-unrendered)) {
      display: none !important;
    }

    /*
      Functional, not visual. The row with its Grid List's Tab stop, in a
      "virtual" Grid List, once it's scrolled out of view. It stays in the
      accessibility tree and keeps focus, without being seen or taking room.
      Important for the same reason.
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
];
