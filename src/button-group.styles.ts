import { css } from 'lit';

export default [
  css`
    /*
      Functional, not visual. A custom element is inline by default, and an
      inline element around the block that holds the buttons would be split
      around it. Inline-block keeps it one box, still in a line with any
      buttons beside it, as a lone button would be.
    */
    :host {
      display: inline-block;
    }
  `,
];
