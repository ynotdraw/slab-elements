import { css } from 'lit';

export default css`
  /*
    The input and the select share a row, lined up along their bottom edges,
    since only the select has a small label above it.
  */
  [part~='fields'] {
    align-items: end;
    display: grid;
    gap: 0.75rem;
    grid-template-columns: repeat(auto-fit, minmax(13rem, 1fr));
  }

  [part~='time-zone-field'] {
    display: grid;
    gap: 0.25rem;
  }

  [part~='time-zone-label'] {
    color: var(--ash);
    font-size: 0.8125rem;
    font-weight: 600;
    letter-spacing: 0.04em;
    text-transform: uppercase;
  }

  [part~='time-zone'] {
    background-color: var(--paper);
    block-size: 3rem;
    border: var(--border);
    border-radius: 0;
    box-sizing: border-box;
    color: inherit;
    cursor: pointer;
    font: inherit;
    inline-size: 100%;
    min-inline-size: 0;
    padding: 0 0.75rem;
    transition:
      border-color 100ms,
      box-shadow 100ms,
      translate 100ms;

    &:focus-visible {
      box-shadow: 4px 4px 0 var(--ember);
      outline: 2px solid transparent;
      translate: -2px -2px;
    }

    &:disabled {
      background-color: var(--chalk);
      border-style: dashed;
      color: var(--ash);
      cursor: not-allowed;
    }
  }

  :host(:state(readonly)) [part~='time-zone'] {
    border-style: solid;
    color: inherit;
    cursor: default;
  }

  @media (prefers-reduced-motion: reduce) {
    [part~='time-zone'] {
      transition: none;
    }
  }
`;
