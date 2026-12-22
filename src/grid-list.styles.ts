import { css } from 'lit';

export default [
  css`
    /*
      Functional, not visual. A custom element is inline by default, and the
      grid list holds rows.
    */
    :host {
      display: block;
    }
  `,
  css`
    /*
      Functional, not visual. With "virtual", the rows scroll within the grid,
      whose block size is left to "::part(grid)". Scroll anchoring is off
      because the spacers above the rows change size as they scroll, which it
      would otherwise answer by scrolling more.
    */
    :host([virtual]) [part~='grid'] {
      overflow-anchor: none;
      overflow-y: auto;
    }
  `,
];
