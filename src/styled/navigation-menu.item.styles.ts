import { css } from 'lit';

/*
  The content drops down below the button, over what's below the menu,
  rather than pushing it down.
*/
export default css`
  :host {
    position: relative;
  }

  [part~='trigger'] {
    align-items: center;
    background-color: transparent;
    border: 0;
    border-radius: 999px;
    color: var(--ink);
    cursor: pointer;
    display: flex;
    font-family: var(--font-body);
    font-size: 0.9375rem;
    font-weight: 500;
    gap: 0.375rem;
    padding: 0.4375rem 0.875rem;

    /*
      The marker. Its text is decorative, so it's given empty alternative
      text: the button's expanded state already says whether it's open.
    */
    &::after {
      block-size: 0.375rem;
      border-block-end: 1.5px solid var(--ash);
      border-inline-end: 1.5px solid var(--ash);
      content: '';
      inline-size: 0.375rem;
      rotate: 45deg;
      transition: rotate 150ms;
      translate: 0 -0.125rem;
    }

    &:hover {
      background-color: color-mix(in srgb, var(--ink) 7%, transparent);
    }

    &:focus-visible {
      outline: 3px solid var(--ember);
      outline-offset: 2px;
    }
  }

  :host([open]) [part~='trigger'] {
    background-color: color-mix(in srgb, var(--ink) 7%, transparent);

    &::after {
      rotate: 225deg;
      translate: 0 0.125rem;
    }
  }

  /* Hidden while closed, so this runs each time it opens. */
  [part~='content'] {
    animation: drop 150ms ease-out;
    background-color: var(--paper);
    border: var(--border);
    border-radius: 14px;
    box-shadow: var(--shadow);
    color: var(--ink);
    font-family: var(--font-body);
    inset-block-start: calc(100% + 0.5rem);
    inset-inline-start: -0.25rem;
    min-inline-size: 12rem;
    padding: 0.3125rem;
    position: absolute;
    z-index: 1;
  }

  [part~='list'] {
    list-style: none;
    margin: 0;
    padding: 0;
  }

  ::slotted(a) {
    border-radius: 8px;
    color: var(--ink);
    display: block;
    padding: 0.5rem 0.875rem 0.5rem 0.75rem;
    text-decoration: none;
    transition:
      background-color 100ms,
      color 100ms;
  }

  ::slotted(a:hover) {
    background-color: color-mix(in srgb, var(--ink) 7%, transparent);
  }

  ::slotted(a:focus-visible) {
    outline: 3px solid var(--ember);
    outline-offset: -3px;
  }

  ::slotted([aria-current='page']) {
    font-weight: 600;
  }

  @keyframes drop {
    from {
      opacity: 0;
      translate: 0 -0.375rem;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    [part~='trigger']::after,
    ::slotted(a) {
      transition: none;
    }

    [part~='content'] {
      animation: none;
    }
  }
`;
