import { css } from 'lit';

export default css`
  :host {
    align-items: center;
    background-color: var(--paper);
    border: var(--border);
    border-radius: var(--radius);
    box-shadow: var(--shadow);
    color: var(--ink);
    font-family: var(--font-body);
    gap: 0.75rem;
    padding: 0.75rem;
  }

  /* Faded at either edge, so items slide in and out rather than appear. */
  [part~='viewport'] {
    mask-image: linear-gradient(
      to right,
      transparent,
      #000 2rem,
      #000 calc(100% - 2rem),
      transparent
    );
  }

  :host([orientation='vertical']) [part~='viewport'] {
    align-self: stretch;
    mask-image: linear-gradient(
      to bottom,
      transparent,
      #000 2rem,
      #000 calc(100% - 2rem),
      transparent
    );
  }

  [part~='track'] {
    align-items: center;
    gap: 2rem;
  }

  [part~='button'] {
    background-color: var(--paper);
    block-size: 2.5rem;
    border: var(--border);
    border-radius: var(--radius);
    box-shadow: var(--shadow-sm);
    color: var(--ink);
    cursor: pointer;
    flex: none;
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

    @media (prefers-reduced-motion: reduce) {
      transition: none;
    }
  }
`;
