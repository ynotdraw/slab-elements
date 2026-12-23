import { css } from 'lit';

/*
  The check box of a selectable Table is a native one, drawn square like Grid
  List's: an ink border, filled with ember inside a ring of paper when it's
  checked, and with a bar of ember when only some rows are.
*/
export default css`
  :host {
    border-block-end: 1px solid var(--ash);
  }

  :host(:last-child) {
    border-block-end: none;
  }

  :host(:state(selected)) {
    background-color: var(--chalk);
  }

  :host(:state(disabled)) {
    color: var(--ash);
  }

  [part~='selection-cell'] {
    inline-size: 1px;
    padding-block: 0.625rem;
    padding-inline: 0.75rem 0;
    vertical-align: middle;
  }

  /* In a Data Grid, where the check box's cell takes focus without one. */
  [part~='selection-cell']:focus-visible {
    outline: 3px solid var(--ember);
    outline-offset: -3px;
  }

  [part~='checkbox'] {
    appearance: none;
    background-color: var(--paper);
    block-size: 1rem;
    border: var(--border);
    border-radius: var(--radius);
    box-sizing: border-box;
    cursor: pointer;
    display: block;
    inline-size: 1rem;
    margin: 0;

    &:checked {
      background: linear-gradient(var(--ember), var(--ember));
      border-color: var(--ember);
      box-shadow: inset 0 0 0 2px var(--paper);
    }

    &:indeterminate {
      background: linear-gradient(var(--ember), var(--ember)) center / 0.5rem
        2px no-repeat;
    }

    &:disabled {
      border-color: var(--ash);
      cursor: not-allowed;
    }

    &:focus-visible {
      outline: 3px solid var(--ember);
      outline-offset: 2px;
    }

    /* The system's own, which forced colors can draw. */
    @media (forced-colors: active) {
      appearance: auto;
    }
  }

  /* In a reorderable Table: faded while it's dragged, and a line of ember
  on the side the dragged one would land. */
  :host(:state(grabbed)) {
    opacity: 0.5;
  }

  :host(:state(drop-before)) {
    box-shadow: inset 0 2px 0 var(--ember);
  }

  :host(:state(drop-after)) {
    box-shadow: inset 0 -2px 0 var(--ember);
  }

  [part~='handle-cell'] {
    inline-size: 1px;
    padding-block: 0.25rem;
    padding-inline: 0.5rem 0;
    vertical-align: middle;
  }

  /* In a Data Grid, where the handle's cell in a head row takes focus. */
  [part~='handle-cell']:focus-visible {
    outline: 3px solid var(--ember);
    outline-offset: -3px;
  }

  [part~='handle'] {
    align-items: center;
    background: none;
    border: none;
    color: var(--ash);
    cursor: grab;
    display: flex;
    font: inherit;
    font-size: 1.25rem;
    justify-content: center;
    line-height: 1;
    margin: 0;
    min-block-size: 2rem;
    min-inline-size: 1.5rem;
    padding: 0;

    /* Six dots, in two columns. */
    &::before {
      content: '⠿' / '';
    }

    &:hover {
      color: var(--ink);
    }

    &:disabled {
      cursor: not-allowed;
      opacity: 0.4;
    }

    &:focus-visible {
      outline: 3px solid var(--ember);
      outline-offset: 2px;
    }
  }

  :host(:state(grabbed)) [part~='handle'] {
    color: var(--ember-deep);
    cursor: grabbing;
  }
`;
