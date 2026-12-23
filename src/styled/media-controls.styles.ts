import { css } from 'lit';

/*
  The sliders are native range inputs, styled like Slider's but thinner, and
  filled from the custom properties Media Controls sets on them. Chromium and
  WebKit put the thumb at the top of the track's content box rather than
  centering it, so it's pulled up by the difference.
*/
export default css`
  :host {
    background-color: var(--paper);
    border: var(--border);
    border-radius: var(--radius);
    box-shadow: var(--shadow);
    color: var(--ink);
    container-type: inline-size;
    font-family: var(--font-body);
    overflow: hidden;
  }

  ::slotted(video) {
    aspect-ratio: 16 / 9;
    background-color: #000;
    cursor: pointer;
    display: block;
    inline-size: 100%;
  }

  [part~='controls'] {
    align-items: center;
    display: flex;
    gap: 0.5rem;
    padding: 0.75rem;
  }

  [part~='play-button'],
  [part~='mute-button'],
  [part~='captions-button'],
  [part~='fullscreen-button'] {
    align-items: center;
    background-color: transparent;
    block-size: 2.25rem;
    border: 0;
    border-radius: 999px;
    color: var(--ink);
    cursor: pointer;
    display: inline-flex;
    flex: none;
    font-family: var(--font-display);
    font-size: 0.875rem;
    font-weight: 600;
    justify-content: center;
    min-inline-size: 2.25rem;
    padding: 0 0.5rem;
    transition: background-color 100ms;

    &:hover {
      background-color: var(--chalk);
    }

    &:focus-visible {
      box-shadow: var(--ring);
      outline: none;
    }

    &:disabled {
      cursor: not-allowed;
      opacity: 0.5;
    }
  }

  [part~='play-button'] {
    background-color: var(--ember);
    block-size: 2.75rem;
    color: #fff;
    min-inline-size: 2.75rem;

    &:hover {
      background-color: var(--ember-deep);
    }
  }

  :host(:state(captions)) [part~='captions-button'] {
    background-color: color-mix(in srgb, var(--ember) 16%, transparent);
    color: var(--ember-deep);
  }

  ::slotted(svg) {
    block-size: 1.25rem;
    inline-size: 1.25rem;
  }

  [part~='time'] {
    color: var(--ash);
    flex: none;
    font-family: var(--font-mono);
    font-size: 0.8125rem;
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
  }

  [part~='seek'],
  [part~='volume'] {
    appearance: none;
    block-size: 1.5rem;
    cursor: pointer;
    margin: 0;
    min-inline-size: 0;

    &::-webkit-slider-runnable-track {
      background: transparent;
      block-size: 0.25rem;
      border: 0;
      border-radius: 999px;
    }

    &::-moz-range-track {
      background: transparent;
      block-size: 0.25rem;
      border: 0;
      border-radius: 999px;
    }

    &::-webkit-slider-thumb {
      appearance: none;
      background-color: #fff;
      block-size: 0.875rem;
      border: 0;
      border-radius: 50%;
      box-shadow:
        0 0 0 0.5px rgb(0 0 0 / 12%),
        0 1px 4px rgb(0 0 0 / 24%);
      inline-size: 0.875rem;
      margin-block-start: calc((0.25rem - 0.875rem) / 2);
    }

    &::-moz-range-thumb {
      background-color: #fff;
      block-size: 0.875rem;
      border: 0;
      border-radius: 50%;
      box-shadow:
        0 0 0 0.5px rgb(0 0 0 / 12%),
        0 1px 4px rgb(0 0 0 / 24%);
      box-sizing: border-box;
      inline-size: 0.875rem;
    }

    &:focus-visible {
      outline: none;
    }

    &:focus-visible::-webkit-slider-thumb {
      box-shadow: var(--ring);
    }

    &:focus-visible::-moz-range-thumb {
      box-shadow: var(--ring);
    }

    &:disabled {
      cursor: not-allowed;
      opacity: 0.5;
    }
  }

  /*
    The fills are drawn on the inputs themselves, a line the track's height
    across their middle, rather than on their tracks. Safari doesn't repaint a
    track's pseudo-element when a custom property it uses changes, so a fill
    there stays where it was first drawn.
  */
  [part~='seek'] {
    background: linear-gradient(
        to right,
        var(--ember) var(--media-controls-played, 0%),
        color-mix(in srgb, var(--ink) 28%, transparent)
          var(--media-controls-played, 0%) var(--media-controls-buffered, 0%),
        color-mix(in srgb, var(--ink) 14%, transparent)
          var(--media-controls-buffered, 0%)
      )
      center / 100% 0.25rem no-repeat;
    border-radius: 999px;
    flex: 1 1 auto;
  }

  [part~='volume'] {
    background: linear-gradient(
        to right,
        var(--ember) var(--media-controls-volume, 100%),
        color-mix(in srgb, var(--ink) 14%, transparent)
          var(--media-controls-volume, 100%)
      )
      center / 100% 0.25rem no-repeat;
    border-radius: 999px;
    flex: 0 1 5rem;
  }

  /* Full screen, the card fills the screen and the video takes what's left. */
  :host(:state(fullscreen)) {
    border: 0;
    border-radius: 0;
  }

  :host(:state(fullscreen)) ::slotted(video) {
    aspect-ratio: auto;
  }

  /*
    On a phone, the seek bar gets a row of its own above the buttons, and
    the volume slider goes, since a phone has buttons of its own for it.
  */
  @container (inline-size < 26rem) {
    [part~='controls'] {
      flex-wrap: wrap;
    }

    [part~='seek'] {
      flex-basis: 100%;
      order: -1;
    }

    [part~='time'] {
      margin-inline-end: auto;
    }

    [part~='volume'] {
      display: none;
    }
  }
`;
