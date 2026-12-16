import { css } from 'lit';

/*
  The thumb is centered on its value, so at either end of the track half of
  it hangs off. The track is inset by half a thumb so it stays inside the
  host. A checkerboard sits under the alpha track's gradient, so a clear
  color reads as clear.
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

  [part~='track'] {
    block-size: 0.875rem;
    border: var(--border);
    border-radius: var(--radius);
    box-sizing: border-box;
    margin: 0.5rem;
  }

  :host([channel='alpha']) [part~='track'] {
    background:
      linear-gradient(to right, var(--color-slider-stops)),
      repeating-conic-gradient(var(--chalk) 0 25%, var(--paper) 0 50%) 0 0 /
        0.75rem 0.75rem;
  }

  :host([channel='alpha']:dir(rtl)) [part~='track'] {
    background:
      linear-gradient(to left, var(--color-slider-stops)),
      repeating-conic-gradient(var(--chalk) 0 25%, var(--paper) 0 50%) 0 0 /
        0.75rem 0.75rem;
  }

  [part~='thumb'] {
    background-color: var(--color-slider-opaque);
    block-size: 1.875rem;
    border: 2px solid var(--paper);
    box-shadow: 0 0 0 2px var(--ink);
    box-sizing: border-box;
    inline-size: 1rem;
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

  :host(:not(:state(disabled))) [part~='track'] {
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
