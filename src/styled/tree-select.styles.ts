import { css } from 'lit';

/*
  On top of Select's styles, which give the label, the combobox and the panel.
  Focus stays on the combobox, so the tree inside the panel has no ring of its
  own, and the active Tree Item shows where the keyboard is.
*/
export default css`
  [part~='tree'] {
    font-family: var(--font-body);
  }
`;
