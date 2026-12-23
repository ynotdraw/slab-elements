import { css } from 'lit';

export default css`
  :host {
    align-items: center;
    border-radius: 8px;
    cursor: pointer;
    display: flex;
    font-family: var(--font-body);
    gap: 0.75rem;
    justify-content: space-between;
    padding: 0.5rem 0.875rem 0.5rem 0.75rem;
    transition:
      background-color 100ms,
      border-color 100ms,
      color 100ms;
  }

  /*
    Before ":state(active)", which wins when both apply. Hovering doesn't make
    an Option active, as in the APG's select-only combobox, so the keyboard's
    place stays visible beside the pointer's.
  */
  :host(:hover) {
    background-color: color-mix(in srgb, var(--ink) 5%, transparent);
  }

  /*
    A soft tint rather than a fill, so the list stays calm while the keyboard
    moves through it. The selected Option's check is ember.
  */
  :host(:state(active)) {
    background-color: color-mix(in srgb, var(--ink) 9%, transparent);
  }

  :host(:state(selected)) {
    font-weight: 600;
  }

  /* The check: a corner of border, turned. */
  :host(:state(selected))::after {
    block-size: 0.625rem;
    border-block-end: 2px solid var(--ember-deep);
    border-inline-end: 2px solid var(--ember-deep);
    content: '';
    flex-shrink: 0;
    inline-size: 0.3125rem;
    rotate: 45deg;
    translate: 0 -0.125rem;
  }

  :host(:state(disabled)) {
    color: var(--ash);
    cursor: not-allowed;
    text-decoration: line-through;
  }

  :host(:state(disabled):state(active)) {
    color: var(--ash);
  }

  @media (prefers-reduced-motion: reduce) {
    :host {
      transition: none;
    }
  }

  /* In a reorderable Listbox: faded while it's dragged, and a line of ember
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
`;
