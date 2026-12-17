import { css } from 'lit';

export default css`
  :host {
    align-items: center;
    color: var(--ink);
    column-gap: 1rem;
    display: grid;
    font-family: var(--font-body);
    grid-template-columns: 1fr auto;
  }

  :host(:state(disabled)) {
    color: var(--ash);
  }

  [part~='label'] {
    cursor: pointer;
    font-family: var(--font-display);
    font-size: 1.0625rem;
    font-weight: 600;
  }

  :host(:state(required)) [part~='label']::after {
    color: var(--ember-deep);
    content: ' *' / '';
  }

  [part~='switch'] {
    display: flex;
  }

  /*
    The input is the track, and the thumb is a circle of background drawn on
    it, so there's nothing to position and nothing else to focus. It slides
    across by its background position, which animates where a gradient's
    own position wouldn't.
  */
  [part~='input'] {
    appearance: none;
    background-color: color-mix(in srgb, var(--ink) 16%, transparent);
    background-image: radial-gradient(
      circle,
      #fff 0 0.75rem,
      rgb(0 0 0 / 12%) 0.75rem 0.8125rem,
      transparent 0.8125rem
    );
    background-position: 0 50%;
    background-repeat: no-repeat;
    background-size: 1.9375rem 1.9375rem;
    block-size: 1.9375rem;
    border: 0;
    border-radius: 999px;
    cursor: pointer;
    inline-size: 3.1875rem;
    margin: 0;
    transition:
      background-color 200ms ease,
      background-position 200ms cubic-bezier(0.3, 1.4, 0.6, 1);

    &:focus-visible {
      outline: 3px solid var(--ember);
      outline-offset: 2px;
    }

    &:checked {
      background-color: var(--ember);
      background-position: 100% 50%;
    }

    &:disabled {
      cursor: not-allowed;
      opacity: 0.5;
    }
  }

  :host(:state(error)) [part~='input'] {
    box-shadow: 0 0 0 2px var(--ember-deep);
  }

  [part~='description'] {
    color: var(--ash);
    display: block;
    font-size: 0.875rem;
    grid-column: 1 / -1;
  }

  [part~='validity-message'] {
    color: var(--ember-deep);
    display: block;
    font-weight: 600;
  }

  /*
    Forced colors drop gradients, and the thumb is one. Its colors are system
    colors there, so it can keep them.
  */
  @media (forced-colors: active) {
    [part~='input'] {
      forced-color-adjust: none;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    [part~='input'] {
      transition: none;
    }
  }
`;
