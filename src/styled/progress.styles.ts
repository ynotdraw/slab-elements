import { css } from 'lit';

/*
  A thin rounded track with a solid ember fill. While it's indeterminate, a
  rounded segment slides across it and back in from the start.
*/
export default css`
  :host {
    color: var(--ink);
    display: grid;
    font-family: var(--font-body);
    gap: 0.5rem;
  }

  [part~='label'] {
    font-family: var(--font-display);
    font-size: 1.0625rem;
    font-weight: 600;
  }

  [part~='progress'] {
    appearance: none;
    background-color: color-mix(in srgb, var(--ink) 12%, transparent);
    block-size: 0.5rem;
    border: 0;
    border-radius: 999px;
    inline-size: 100%;
    overflow: hidden;

    &::-webkit-progress-bar {
      background-color: transparent;
    }

    &::-webkit-progress-value {
      background-color: var(--ember);
      border-radius: 999px;
      transition: inline-size 200ms;
    }

    &::-moz-progress-bar {
      background-color: var(--ember);
      border-radius: 999px;
    }
  }

  /*
    The segment is 40% of the track. A background's percentage position is a
    share of the track less the segment, so -66.67% starts it just off the
    start and 166.67% ends it just off the end.
  */
  :host(:state(indeterminate)) [part~='progress'] {
    animation: slide 1.4s ease-in-out infinite;
    background:
      linear-gradient(var(--ember), var(--ember)) -66.67% 0 / 40% 100% no-repeat
        border-box,
      color-mix(in srgb, var(--ink) 12%, transparent);

    &::-moz-progress-bar {
      background: transparent;
    }
  }

  @keyframes slide {
    to {
      background-position-x: 166.67%, 0;
    }
  }

  /*
    Forced colors drop gradients, and the indeterminate segment is one. Its
    colors are system colors there, so it can keep them.
  */
  @media (forced-colors: active) {
    [part~='progress'] {
      forced-color-adjust: none;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    :host(:state(indeterminate)) [part~='progress'] {
      animation: none;
    }

    [part~='progress']::-webkit-progress-value {
      transition: none;
    }
  }
`;
