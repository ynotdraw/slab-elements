import { css } from 'lit';

/*
  The Wizard focuses the panel when the user moves to it, for a screenreader.
  A ring only shows when that was from the keyboard.
*/
export default css`
  :host {
    display: grid;
    gap: 1rem;
  }

  :host(:focus-visible) {
    border-radius: var(--radius);
    outline: 3px solid var(--ember);
    outline-offset: 0.5rem;
  }

  ::slotted(p) {
    margin: 0;
  }
`;
