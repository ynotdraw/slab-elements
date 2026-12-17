import { css } from 'lit';

/*
  The bar, and the hairlines between its buttons, which are the bar's own
  color showing through the gaps between them. It clips its buttons to its
  rounded corners. A border on each button would lose
  to the page's own styles for it, which win over "::slotted()".

  A split button's second button is in its Menu rather than slotted into the
  group, so it can't be reached from here. The buttons are styled where
  they're written, as the examples' buttons are, with a paper face.
*/
export default css`
  [part~='group'] {
    background-color: var(--line);
    border: var(--border);
    border-radius: var(--radius);
    box-shadow: var(--shadow-sm);
    display: flex;
    gap: 1px;
    inline-size: fit-content;
    overflow: clip;
  }

  :host([orientation='vertical']) [part~='group'] {
    flex-direction: column;
  }

  ::slotted(*) {
    background-color: var(--paper);
  }
`;
