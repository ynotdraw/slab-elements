import { css } from 'lit';

/*
  The divider is a thin white line with a soft shadow either side, so it
  shows over light and dark images alike. The grip at its middle is a white
  circle with a soft shadow, for an icon slotted into "handle", that grows a
  little while the comparison is hovered or dragged.
*/
export default css`
  :host {
    border-radius: var(--radius);
    box-shadow: var(--shadow);
    color: var(--ink);
    cursor: ew-resize;
    font-family: var(--font-body);
    overflow: clip;
    user-select: none;
  }

  :host([orientation='horizontal']) {
    cursor: ns-resize;
  }

  [part~='divider'] {
    background-color: white;
    box-shadow: 0 0 6px rgb(0 0 0 / 35%);
    inline-size: 2px;
  }

  :host([orientation='horizontal']) [part~='divider'] {
    block-size: 2px;
    inline-size: auto;
  }

  [part~='handle'] {
    align-items: center;
    backdrop-filter: blur(8px);
    background-color: rgb(255 255 255 / 88%);
    block-size: 2.75rem;
    border-radius: 50%;
    box-shadow:
      0 0 0 1px rgb(0 0 0 / 8%),
      0 4px 14px rgb(0 0 0 / 28%);
    color: #1d1a17;
    display: flex;
    font-size: 1.25rem;
    inline-size: 2.75rem;
    justify-content: center;
    line-height: 1;
    transition: scale 150ms ease-out;
  }

  :host([orientation='horizontal']) [part~='handle'] {
    rotate: 90deg;
  }

  :host(:hover) [part~='handle'],
  :host(:state(dragging)) [part~='handle'] {
    scale: 1.08;
  }

  [part~='handle'][part~='focus-visible'] {
    outline: 3px solid var(--ember);
    outline-offset: 2px;
  }

  :host(:state(disabled)) {
    cursor: not-allowed;
  }

  :host(:state(disabled)) [part~='handle'],
  :host(:state(disabled):hover) [part~='handle'] {
    color: var(--ash);
    scale: 1;
  }

  @media (prefers-reduced-motion: reduce) {
    [part~='handle'] {
      transition: none;
    }
  }
`;
