import { css } from 'lit';

/*
  A rounded paper window with a soft shadow, as Dialog's is, but
  smaller and off to the side, in the end corner of the viewport, until it's
  moved. Its title bar is the label, with the move handle beside it, and both
  stay at the top as what's in it scrolls. The resize handle is in the
  bottom corner. Neither handle shows its text, which is still its name: the
  move handle is a grip of dots, and the resize handle diagonal lines.
*/
export default css`
  [part~='dialog'] {
    align-content: start;
    animation: rise 150ms ease-out;
    background-color: var(--paper);
    block-size: 18rem;
    border: 1px solid var(--line);
    border-radius: 16px;
    box-shadow: var(--shadow);
    color: var(--ink);
    font-family: var(--font-body);
    grid-template-columns: 1fr auto;
    inline-size: min(22rem, 100% - 2rem);
    inset-block: auto 2rem;
    inset-inline: auto 2rem;
    line-height: 1.5;
    margin: 0;
    max-block-size: calc(100dvh - 2rem);
    max-inline-size: calc(100vw - 2rem);
    min-block-size: 9rem;
    min-inline-size: 12rem;
    overflow: auto;
    padding: 0 1rem 1.5rem;
    z-index: 1;

    &:focus-visible {
      outline: 3px solid var(--ember);
      outline-offset: 3px;
    }
  }

  :host(:state(open)) [part~='dialog'] {
    display: grid;
  }

  /* Lifted a little further while it's moved. */
  :host(:state(moving)) [part~='dialog'] {
    box-shadow:
      0 4px 12px rgb(0 0 0 / 10%),
      0 28px 60px rgb(0 0 0 / 20%);
  }

  [part~='label'],
  [part~='move-handle'] {
    backdrop-filter: blur(12px);
    background-color: color-mix(in srgb, var(--paper) 85%, transparent);
    border-block-end: var(--border);
    inset-block-start: 0;
    position: sticky;
    z-index: 1;
  }

  [part~='label'] {
    color: var(--ink);
    cursor: grab;
    font-family: var(--font-display);
    font-size: 1.125rem;
    font-weight: 600;
    grid-column: 1;
    grid-row: 1;
    margin-inline-start: -1rem;
    padding: 0.5rem 1rem;
  }

  :host(:state(moving)) [part~='label'] {
    cursor: grabbing;
  }

  /* A grip of six dots, in place of the text. */
  [part~='move-handle'] {
    /*
      The dots only in its content box, and the bar's color under them all
      the way to its edges.
    */
    background:
      radial-gradient(circle, var(--ash) 1.5px, transparent 2px) center / 6px
        6px content-box,
      color-mix(in srgb, var(--paper) 85%, transparent);
    border-block-start: 0;
    border-inline: 0;
    color: transparent;
    cursor: grab;
    font-size: 0;
    grid-column: 2;
    grid-row: 1;
    inline-size: 2.5rem;
    margin-inline-end: -1rem;
    padding: 0.875rem 0.875rem 0.875rem 0.75rem;

    &:focus-visible {
      outline: 3px solid var(--ember);
      outline-offset: -5px;
    }
  }

  ::slotted(*) {
    grid-column: 1 / -1;
  }

  /* Diagonal lines in the bottom corner, in place of the text. */
  [part~='resize-handle'] {
    background: linear-gradient(
      135deg,
      transparent 45%,
      var(--ink) 45% 52%,
      transparent 52% 65%,
      var(--ink) 65% 72%,
      transparent 72%
    );
    block-size: 1rem;
    border: 0;
    color: transparent;
    cursor: nwse-resize;
    font-size: 0;
    inline-size: 1rem;
    inset-block-end: 0.25rem;
    inset-inline-end: 0.25rem;
    opacity: 0.7;
    padding: 0;
    position: absolute;

    &:hover {
      opacity: 1;
    }

    &:focus-visible {
      outline: 3px solid var(--ember);
      outline-offset: 2px;
    }
  }

  :host(:dir(rtl)) [part~='resize-handle'] {
    cursor: nesw-resize;
    scale: -1 1;
  }

  @keyframes rise {
    from {
      opacity: 0;
      translate: 0 1rem;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    [part~='dialog'] {
      animation: none;
    }
  }
`;
