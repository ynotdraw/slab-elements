import { css } from 'lit';

/*
  Listbox's styles and Text Field's input, then these. The input sits on top
  of the list, sharing its border, so the two read as one box. The input is
  raised above the list so its focus shadow isn't hidden by it.
*/
export default css`
  [part~='input'] {
    position: relative;
    z-index: 1;
  }

  [part~='listbox'] {
    border-block-start: 0;
  }

  :host(:state(empty)) [part~='empty'] {
    background-color: var(--paper);
    border: var(--border);
    border-block-start: 0;
    border-radius: var(--radius);
    color: var(--ash);
    padding: 0.75rem;
  }
`;
