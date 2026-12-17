import { css } from 'lit';

/*
  The thumb is centered on its value, so at either end of the track half of
  it hangs off. The track is inset by half a thumb, 0.875rem, so it stays inside the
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

  /* A capsule, with a hairline inside it so a pale end still has an edge. */
  [part~='track'] {
    block-size: 1rem;
    border-radius: 999px;
    box-shadow: inset 0 0 0 1px rgb(0 0 0 / 10%);
    margin-block: 0.375rem;
    margin-inline: 0.875rem;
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

  /* A round thumb like Slider's: the color in a white ring. */
  [part~='thumb'] {
    background-color: var(--color-slider-opaque);
    block-size: 1.75rem;
    border: 3px solid #fff;
    border-radius: 50%;
    box-shadow:
      0 0 0 0.5px rgb(0 0 0 / 12%),
      0 3px 8px rgb(0 0 0 / 22%);
    box-sizing: border-box;
    inline-size: 1.75rem;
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
