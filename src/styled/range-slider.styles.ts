import { css } from 'lit';

/*
  The thumbs are centered on their values, so at either end of the track half
  of one hangs off it. The track is inset by half a thumb, 0.875rem, so they stay inside
  the host.
*/
export default css`
  :host {
    color: var(--ink);
    display: grid;
    font-family: var(--font-body);
  }

  [part~='container'] {
    display: grid;
    gap: 0.5rem;
  }

  [part~='label'] {
    font-family: var(--font-display);
    font-size: 1.0625rem;
    font-weight: 600;
  }

  [part~='track'] {
    background-color: color-mix(in srgb, var(--ink) 14%, transparent);
    block-size: 0.375rem;
    border-radius: 999px;
    cursor: pointer;
    margin-block: 0.6875rem;
    margin-inline: 0.875rem;
  }

  [part~='range'] {
    background-color: var(--ember);
    border-radius: 999px;
  }

  /* Round white thumbs, like Slider's. */
  [part~='start'],
  [part~='end'] {
    background-color: #fff;
    block-size: 1.75rem;
    border-radius: 50%;
    box-shadow:
      0 0 0 0.5px rgb(0 0 0 / 8%),
      0 3px 8px rgb(0 0 0 / 18%);
    inline-size: 1.75rem;
  }

  [part~='start'][part~='focus-visible'],
  [part~='end'][part~='focus-visible'] {
    outline: 3px solid var(--ember);
    outline-offset: 3px;
  }

  [part~='description'] {
    color: var(--ash);
    display: block;
    font-size: 0.875rem;
  }

  :host(:state(disabled)) [part~='track'] {
    cursor: not-allowed;
    opacity: 0.5;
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
