import { css } from 'lit';

export default [
  css`
    /*
      Functional, not visual. A custom element is inline by default, and the
      tree holds rows of Tree Items.
    */
    :host {
      display: block;
    }

    /*
      Functional, not visual. With "virtual", the Tree Items scroll within the
      tree, whose block size is left to "::part(tree)". Scroll anchoring is off
      because the spacers above the Tree Items change size as they scroll,
      which it would otherwise answer by scrolling more.
    */
    :host([virtual]) [part~='tree'] {
      overflow-anchor: none;
      overflow-y: auto;
    }
  `,
];
