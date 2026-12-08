import { css } from 'lit';

/*
  The ring is 1.5rem thick, and the thumb sits in the middle of it.
*/
export default css`
  :host {
    --color-wheel-thickness: 1.5rem;

    color: var(--ink);
    display: grid;
    font-family: var(--font-body);
    gap: 0.75rem;
    max-inline-size: 12rem;
  }

  [part~='label'] {
    font-family: var(--font-display);
    font-size: 1.0625rem;
    font-weight: 600;
  }

  [part~='track'] {
    box-shadow: inset 0 0 0 2px var(--ink);
  }

  [part~='thumb'] {
    background-color: var(--color-wheel-opaque);
    block-size: 1.25rem;
    border: 2px solid var(--paper);
    border-radius: 50%;
    box-shadow: 0 0 0 2px var(--ink);
    box-sizing: border-box;
    inline-size: 1.25rem;
  }

  [part~='focus-visible'] {
    outline: 3px solid var(--ember);
    outline-offset: 3px;
  }

  [part~='description'] {
    color: var(--ash);
    display: block;
    font-size: 0.875rem;
  }

  :host(:state(disabled)) {
    opacity: 0.5;
  }

  :host(:not(:state(disabled))) [part~='wheel'] {
    cursor: pointer;
  }

  [part~='validity-message'] {
    color: var(--ember-deep);
    display: block;
    font-size: 0.875rem;
    font-weight: 600;
    margin-block-start: 0.375rem;

    &::before {
      content: '■ ' / '';
    }
  }
`;
