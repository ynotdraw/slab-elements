import { css } from 'lit';

/*
  The thumb is centered on its value, so at the area's edges half of it hangs
  off. The area is inset by half a thumb so it stays inside the host.
*/
export default css`
  :host {
    color: var(--ink);
    display: grid;
    font-family: var(--font-body);
    gap: 0.75rem;
    max-inline-size: 20rem;
  }

  [part~='label'] {
    font-family: var(--font-display);
    font-size: 1.0625rem;
    font-weight: 600;
  }

  [part~='area'] {
    block-size: 10rem;
    border: var(--border);
    border-radius: var(--radius);
    box-sizing: border-box;
    margin: 0.625rem;
  }

  [part~='thumb'] {
    background-color: var(--color-area-opaque);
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

  :host(:not(:state(disabled))) [part~='area'] {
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
