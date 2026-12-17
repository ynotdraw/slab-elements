import { css } from 'lit';

export default css`
  :host {
    border-radius: 8px;
    color: var(--ink);
    cursor: pointer;
    font-family: var(--font-body);
    font-size: 0.875rem;
    font-weight: 500;
    padding: 0.375rem 0.875rem;
    transition:
      background-color 100ms,
      box-shadow 100ms,
      color 100ms;
  }

  :host(:hover) {
    background-color: color-mix(in srgb, var(--ink) 6%, transparent);
  }

  :host(:focus-visible) {
    outline: 3px solid var(--ember);
    outline-offset: 0;
  }

  /*
    As specific as the hover above, and after it, so a pressed button stays
    raised while it's hovered. Its text is "--ember-deep", which holds 4.5:1
    on paper.
  */
  :host(:state(pressed)) {
    background-color: var(--paper);
    box-shadow: var(--shadow-sm);
    color: var(--ember-deep);
    font-weight: 600;
  }

  :host(:state(disabled)) {
    background-color: transparent;
    color: var(--ash);
    cursor: not-allowed;
    text-decoration: line-through;
  }

  @media (prefers-reduced-motion: reduce) {
    :host {
      transition: none;
    }
  }
`;
