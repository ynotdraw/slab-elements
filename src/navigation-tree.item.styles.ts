import { css } from 'lit';

export default [
  css`
    /*
      Functional, not visual. A custom element is inline by default, and an
      item holds a row with its children below it.
    */
    :host {
      display: block;
    }

    /*
      A collapsed item's children are hidden, and so is the empty list of an
      item with none. Important, because a design's own \`display\` on
      "::part(group)" would otherwise win over a shadow root's styles and show
      them. An important declaration in a shadow root wins over one from
      outside it.
    */
    :host(:not([expanded])) [part~='group'],
    :host(:not(:state(parent))) [part~='group'] {
      display: none !important;
    }
  `,
];
