import { css } from 'lit';

/*
  The dial is a ring with the angle in its center. The needle is a line from
  near the center out to the thumb, which sits just inside the ring.
*/
export default css`
  :host {
    color: var(--ink);
    display: grid;
    font-family: var(--font-body);
    gap: 0.75rem;
    max-inline-size: 10rem;
  }

  [part~='label'] {
    font-family: var(--font-display);
    font-size: 1.0625rem;
    font-weight: 600;
  }

  [part~='dial'] {
    background-color: var(--paper);
    border: var(--border);
    border-radius: 50%;
    box-sizing: border-box;
    padding: 0.625rem;
  }

  [part~='value-text'] {
    font-family: var(--font-display);
    font-size: 1.25rem;
    font-variant-numeric: tabular-nums;
    font-weight: 600;
  }

  /*
    The line stops short of the center, so it doesn't run through the angle.
  */
  [part~='needle'] {
    background: linear-gradient(var(--ember), var(--ember)) no-repeat center
      top / 2px calc(50% - 1.75rem);
  }

  [part~='thumb'] {
    background-color: var(--ember);
    block-size: 1.25rem;
    border: 2px solid var(--paper);
    border-radius: 50%;
    box-shadow: 0 0 0 2px var(--ink);
    box-sizing: border-box;
    inline-size: 1.25rem;
    translate: 0 -50%;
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

  :host(:not(:state(disabled))) [part~='dial'] {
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
