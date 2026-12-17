import { css } from 'lit';

/*
  Listbox's styles and Text Field's input, then these. The list is a card of
  its own under the input, a little apart, so the two don't read as one box
  with mismatched corners. The input is raised so its focus ring isn't
  hidden by the list.
*/
export default css`
  [part~='input'] {
    position: relative;
    z-index: 1;
  }

  [part~='listbox'] {
    box-shadow: var(--shadow-sm);
    margin-block-start: 0.5rem;
  }

  :host(:state(empty)) [part~='empty'] {
    background-color: var(--paper);
    border: var(--border);
    border-radius: var(--radius);
    color: var(--ash);
    margin-block-start: 0.5rem;
    padding: 0.75rem;
  }
`;
