import { css } from 'lit';

/*
  The bar, and the ink rules between its buttons, which are the bar's ink
  showing through the gaps between them. A border on each button would lose
  to the page's own styles for it, which win over "::slotted()".

  A split button's second button is in its Menu rather than slotted into the
  group, so it can't be reached from here. The buttons are styled where
  they're written, as the examples' buttons are, with a paper face.
*/
export default css`
  [part~='group'] {
    background-color: var(--ink);
    border: var(--border);
    border-radius: var(--radius);
    box-shadow: var(--shadow);
    display: flex;
    gap: 2px;
    inline-size: fit-content;
  }

  :host([orientation='vertical']) [part~='group'] {
    flex-direction: column;
  }

  ::slotted(*) {
    background-color: var(--paper);
  }
`;
