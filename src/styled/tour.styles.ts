import { css } from 'lit';

/*
  The dialog is Popover's paper panel: the step's title, with the close button
  beside it in the top corner, then the step, then a row of the progress, Back
  and Next.
  Beside an anchor it keeps a gap from it. The anchor gets an ember outline,
  drawn by the highlight laid over it. A closed popover isn't displayed, so
  the entrance runs each time the dialog shows.
*/
export default css`
  [part~='popover'] {
    animation: drop 150ms ease-out;
    background-color: var(--paper);
    border: var(--border);
    border-radius: var(--radius);
    box-shadow: var(--shadow);
    color: var(--ink);
    font-family: var(--font-body);
    gap: 0.75rem 1rem;
    grid-template-columns: 1fr auto;
    line-height: 1.5;
    max-inline-size: min(22rem, calc(100vw - 2rem));
    padding: 1rem 1.25rem;

    &:popover-open {
      display: grid;
    }

    &:focus-visible {
      outline: 3px solid var(--ember);
      outline-offset: 3px;
    }
  }

  :host(:state(anchored)) [part~='popover'] {
    margin: 0.75rem;
  }

  [part~='highlight'] {
    border-radius: 2px;
    outline: 3px solid var(--ember);
    outline-offset: 4px;
  }

  [part~='title'] {
    font-family: var(--font-display);
    font-size: 1.25rem;
    font-weight: 700;
    grid-column: 1;
    grid-row: 1;
    line-height: 1.2;
  }

  ::slotted(*),
  [part~='actions'] {
    grid-column: 1 / -1;
  }

  [part~='actions'] {
    align-items: center;
    display: flex;
    gap: 0.5rem;
  }

  [part~='progress'] {
    color: var(--ash);
    font-family: var(--font-mono);
    font-size: 0.8125rem;
    margin-inline-end: auto;
  }

  [part~='close'] {
    align-self: start;
    background: none;
    border: 0;
    color: var(--ash);
    cursor: pointer;
    font-family: var(--font-body);
    font-size: 0.8125rem;
    grid-column: 2;
    grid-row: 1;
    padding: 0;
    text-decoration: underline;

    &:hover {
      color: var(--ink);
    }

    &:focus-visible {
      outline: 3px solid var(--ember);
      outline-offset: 2px;
    }
  }

  [part~='back'],
  [part~='next'] {
    background-color: var(--paper);
    block-size: 2.25rem;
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

    &:active {
      box-shadow: var(--shadow-sm);
    }

    &:focus-visible {
      outline: 3px solid var(--ember);
      outline-offset: 3px;
    }
  }

  [part~='next'] {
    background-color: var(--ink);
    color: var(--paper);

    &:hover {
      background-color: var(--ember-deep);
    }
  }

  :host(:state(first)) [part~='back'] {
    background-color: var(--chalk);
    border-style: dashed;
    box-shadow: none;
    color: var(--ash);
    cursor: not-allowed;
  }

  @keyframes drop {
    from {
      opacity: 0;
      translate: 0 -0.375rem;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    [part~='popover'] {
      animation: none;
    }

    [part~='back'],
    [part~='next'] {
      transition: none;
    }
  }
`;
