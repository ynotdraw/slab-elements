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

  /*
    The button is always there, and hidden at the end, rather than added when
    the user scrolls back: adding it during their first scroll makes iOS hold
    that scroll for a moment. A consumer's "display" on it would otherwise win
    over "[hidden]" and leave it showing.
  */
  :host(:state(at-end)) [part~='button'] {
    display: none !important;
  }
`;
