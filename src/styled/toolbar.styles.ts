import { css } from 'lit';

/*
  The controls are the consumer's own buttons, slotted in, so they're styled
  through "::slotted()". A toggle's "aria-pressed" is what shows it's on.
*/
export default css`
  [part~='toolbar'] {
    background-color: var(--paper);
    border: var(--border);
    border-radius: 14px;
    box-shadow: var(--shadow-sm);
    display: flex;
    gap: 0.125rem;
    inline-size: fit-content;
    padding: 0.3125rem;
  }

  :host([orientation='vertical']) [part~='toolbar'] {
    flex-direction: column;
  }

  ::slotted(button) {
    background-color: transparent;
    border: 0;
    border-radius: 9px;
    color: var(--ink);
    cursor: pointer;
    font-family: var(--font-body);
    font-size: 0.875rem;
    font-weight: 500;
    min-block-size: 2rem;
    padding: 0.375rem 0.75rem;
    transition:
      background-color 100ms,
      color 100ms;
  }

  ::slotted(button:hover) {
    background-color: color-mix(in srgb, var(--ink) 7%, transparent);
  }

  ::slotted(button:focus-visible) {
    outline: 3px solid var(--ember);
    outline-offset: 2px;
  }

  /*
    As specific as the hover above, and after it, so a pressed control keeps
    its tint while it's hovered.
  */
  ::slotted(button[aria-pressed='true']) {
    background-color: color-mix(in srgb, var(--ember) 14%, transparent);
    color: var(--ember-deep);
  }

  ::slotted(button:disabled) {
    background-color: transparent;
    color: var(--ash);
    cursor: not-allowed;
    text-decoration: line-through;
  }

  @media (prefers-reduced-motion: reduce) {
    ::slotted(button) {
      transition: none;
    }
  }
`;
