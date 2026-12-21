import { css } from 'lit';

export default [
  css`
    /*
      Functional, not visual. A custom element is inline by default, and the
      navigation it holds is a block.
    */
    :host {
      display: block;
    }

    /*
      A progressive enhancement. Where it's supported, the browser follows the
      links' sections too, and matches the current one's link with
      ":target-current". Table of Contents doesn't depend on it.
    */
    [part~='list'] {
      scroll-target-group: auto;
    }
  `,
];
