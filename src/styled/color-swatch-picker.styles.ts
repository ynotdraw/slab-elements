import { css } from 'lit';

/*
  Each swatch is a circle. A checkerboard sits under each one, so a clear
  color reads as clear.
*/
export default css`
  :host {
    color: var(--ink);
    display: grid;
    font-family: var(--font-body);
    gap: 0.75rem;
  }

  [part~='label'] {
    font-family: var(--font-display);
    font-size: 1.0625rem;
    font-weight: 600;
  }

  [part~='swatches'] {
    display: flex;
    flex-wrap: wrap;
    gap: 0.5rem;
  }

  [part~='swatch'] {
    background:
      linear-gradient(
        var(--color-swatch-picker-swatch),
        var(--color-swatch-picker-swatch)
      ),
      repeating-conic-gradient(var(--chalk) 0 25%, var(--paper) 0 50%) 0 0 /
        0.75rem 0.75rem;
    block-size: 2rem;
    border: 0;
    border-radius: 50%;
    box-shadow: inset 0 0 0 1px rgb(0 0 0 / 10%);
    box-sizing: border-box;
    inline-size: 2rem;

    &:focus-visible {
      outline: 3px solid var(--ember);
      outline-offset: 2px;
    }
  }

  /* A ring around the swatch, a little apart from it. */
  [part~='selected'] {
    box-shadow:
      inset 0 0 0 1px rgb(0 0 0 / 10%),
      0 0 0 2px var(--paper),
      0 0 0 4px var(--ink);
  }

  [part~='description'] {
    color: var(--ash);
    display: block;
    font-size: 0.875rem;
  }

  :host(:state(disabled)) {
    opacity: 0.5;
  }

  :host(:not(:state(disabled))) [part~='swatch'] {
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
