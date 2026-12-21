import { css } from 'lit';

/*
  The messages are slotted in, so they're styled through "::slotted()". A
  message with "data-from='me'" is the user's own, and sits on the inline
  end.
*/
export default css`
  :host {
    background-color: var(--paper);
    border: var(--border);
    border-radius: var(--radius);
    box-shadow: var(--shadow);
    color: var(--ink);
    font-family: var(--font-body);
    position: relative;
  }

  [part~='log'] {
    border-radius: var(--radius);
    padding: 1rem;

    &:focus-visible {
      outline: 3px solid var(--ember);
      outline-offset: -3px;
    }
  }

  [part~='messages'] {
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
  }

  ::slotted(*) {
    align-self: flex-start;
    background-color: var(--chalk);
    border-radius: 1rem;
    line-height: 1.4;
    margin: 0;
    max-inline-size: 80%;
    padding: 0.5rem 0.875rem;
  }

  ::slotted([data-from='me']) {
    align-self: flex-end;
    background-color: var(--ember-deep);
    color: var(--paper);
  }

  /* Floating over the bottom of the log, centered either way round. */
  [part~='button'] {
    background-color: var(--paper);
    border: var(--border);
    border-radius: 999px;
    box-shadow: var(--shadow);
    color: var(--ink);
    cursor: pointer;
    font-family: var(--font-display);
    font-size: 0.875rem;
    font-weight: 600;
    inline-size: fit-content;
    inset-block-end: 0.75rem;
    inset-inline: 0;
    margin-inline: auto;
    padding: 0.375rem 0.875rem;
    position: absolute;
    transition: background-color 100ms;

    &:hover {
      background-color: var(--chalk);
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
