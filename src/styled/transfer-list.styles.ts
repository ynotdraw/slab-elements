import { css } from 'lit';

export default css`
  :host {
    color: var(--ink);
    container-type: inline-size;
    display: grid;
    font-family: var(--font-body);
  }

  [part~='label'] {
    font-family: var(--font-display);
    font-size: 1.0625rem;
    font-weight: 600;
    margin-block-end: 0.75rem;
  }

  :host(:state(required)) [part~='label']::after {
    color: var(--ember-deep);
    content: ' *' / '';
  }

  /*
    One above the other, with the buttons in a row between them, until
    there's room for them side by side.
  */
  [part~='group'] {
    display: grid;
    gap: 0.75rem;
  }

  [part~='actions'] {
    display: flex;
    flex-wrap: wrap;
    gap: 0.5rem;
    justify-content: center;
  }

  @container (inline-size >= 36rem) {
    [part~='group'] {
      align-items: start;
      grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr);
    }

    [part~='actions'] {
      align-self: center;
      flex-direction: column;
    }
  }

  [part~='add'],
  [part~='add-all'],
  [part~='remove'],
  [part~='remove-all'] {
    background-color: var(--paper);
    block-size: 2.5rem;
    border: var(--border);
    border-radius: var(--radius);
    box-shadow: var(--shadow-sm);
    color: var(--ink);
    cursor: pointer;
    font-family: var(--font-display);
    font-size: 1rem;
    font-weight: 600;
    padding: 0 0.75rem;
    transition:
      background-color 100ms,
      box-shadow 100ms;

    &:hover {
      background-color: var(--chalk);
    }

    &:focus-visible {
      outline: 3px solid var(--ember);
      outline-offset: 3px;
    }
  }

  /*
    A button with nothing to move is "aria-disabled" rather than disabled, so
    it keeps focus after a move, and looks disabled through the lack of its
    state.
  */
  :host(:not(:state(can-add))) [part~='add'],
  :host(:not(:state(can-add-all))) [part~='add-all'],
  :host(:not(:state(can-remove))) [part~='remove'],
  :host(:not(:state(can-remove-all))) [part~='remove-all'] {
    background-color: var(--chalk);
    border-style: dashed;
    box-shadow: none;
    color: var(--ash);
    cursor: not-allowed;
  }

  /*
    Spaced by what's in it rather than by a gap, so a description with
    nothing in it takes no room.
  */
  [part~='description'] {
    color: var(--ash);
    display: grid;
    font-size: 0.875rem;
  }

  ::slotted([slot='description']) {
    margin-block-start: 0.75rem;
  }

  [part~='validity-message'] {
    color: var(--ember-deep);
    font-weight: 600;
    margin-block-start: 0.75rem;

    &::before {
      content: '■ ' / '';
    }
  }

  @media (prefers-reduced-motion: reduce) {
    [part~='add'],
    [part~='add-all'],
    [part~='remove'],
    [part~='remove-all'] {
      transition: none;
    }
  }
`;
