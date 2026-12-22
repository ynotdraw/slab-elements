import { css } from 'lit';

export default [
  css`
    /*
      Functional, not visual. A custom element is inline by default, and the
      Steps, panels and buttons it holds are blocks.
    */
    :host {
      display: block;
    }
  `,
];
