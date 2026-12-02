import { css } from 'lit';

export default [
  css`
    /*
      Functional, not visual. A custom element is inline by default, and a
      drop zone is a block.
    */
    :host {
      display: block;
    }
  `,
];
