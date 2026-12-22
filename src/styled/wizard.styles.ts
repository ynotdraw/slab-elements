import { css } from 'lit';

/*
  The Steps, the panel and the buttons stack with room between them, and
  Back and Next sit at either end. Back is hidden on the first step, where
  it does nothing.
*/
export default css`
  :host {
    display: grid;
    gap: 1.5rem;
  }

  ::slotted([slot='steps']) {
    margin-block-end: 0.25rem;
  }

  [part~='actions'] {
    align-items: center;
    border-block-start: var(--border);
    display: flex;
    gap: 0.5rem;
    justify-content: space-between;
    padding-block-start: 1rem;
  }

  [part~='back'],
  [part~='next'] {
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
    padding: 0 1rem;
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

  [part~='next'] {
    background-color: var(--ink);
    color: var(--paper);
    margin-inline-start: auto;

    &:hover {
      background-color: var(--ember-deep);
    }
  }

  :host(:state(first)) [part~='back'] {
    visibility: hidden;
  }

  @media (prefers-reduced-motion: reduce) {
    [part~='back'],
    [part~='next'] {
      transition: none;
    }
  }
`;
