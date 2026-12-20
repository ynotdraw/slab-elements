import { css } from 'lit';

export default css`
  /*
    Functional, not visual. The log takes what height the host has, and
    scrolls within it, with the button after it.
  */
  :host {
    display: flex;
    flex-direction: column;
  }

  [part~='log'] {
    flex: 1 1 auto;
    min-block-size: 0;
    overflow-y: auto;
  }
`;
