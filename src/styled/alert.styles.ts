import { css } from 'lit';

export default css`
  /*
    A tinted card with an ember dot at its start, and the dismiss button an x
    in a circle. The button's text is its accessible name, so it stays, at no
    size.
  */
  :host {
    align-items: center;
    background-color: color-mix(in srgb, var(--ember) 9%, var(--paper));
    border: 1px solid color-mix(in srgb, var(--ember) 28%, transparent);
    border-radius: 14px;
    color: var(--ink);
    display: flex;
    font-family: var(--font-body);
    gap: 0.25rem;
    line-height: 1.5;
    padding-inline: 1rem 0.5rem;
  }

  :host::before {
    background-color: var(--ember);
    block-size: 0.5rem;
    border-radius: 50%;
    content: '';
    flex-shrink: 0;
    inline-size: 0.5rem;
  }

  :host(:empty) {
    background-color: transparent;
    border: 0;
    padding: 0;
  }

  :host(:empty)::before {
    display: none;
  }

  [part~='alert'] {
    flex-grow: 1;
    padding: 0.875rem 0.5rem;
  }

  :host(:empty) [part~='alert'] {
    padding: 0;
  }

  /* With no message there's nothing to dismiss. */
  :host(:empty) [part~='dismiss-button'] {
    display: none;
  }

  [part~='dismiss-button'] {
    background-color: transparent;
    block-size: 2rem;
    border: 0;
    border-radius: 50%;
    color: var(--ash);
    cursor: pointer;
    display: grid;
    flex-shrink: 0;
    font-size: 0;
    inline-size: 2rem;
    padding: 0;
    place-items: center;
    position: relative;
    transition:
      background-color 100ms,
      color 100ms;

    &::before {
      background-color: currentcolor;
      block-size: 0.6875rem;
      content: '';
      inline-size: 0.6875rem;
      inset: 0;
      margin: auto;
      mask: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 12 12'%3E%3Cpath d='M2 2l8 8M10 2l-8 8' stroke='black' stroke-width='2' stroke-linecap='round'/%3E%3C/svg%3E")
        center / contain no-repeat;
      position: absolute;
    }

    &:hover {
      background-color: color-mix(in srgb, var(--ink) 8%, transparent);
      color: var(--ink);
    }

    &:focus-visible {
      outline: 3px solid var(--ember);
      outline-offset: 0;
    }

    @media (prefers-reduced-motion: reduce) {
      transition: none;
    }
  }
`;
