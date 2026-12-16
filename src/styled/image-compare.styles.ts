import { css } from 'lit';

/*
  The divider is a paper bar edged in ink, so it shows over light and dark
  images alike. The grip at its middle is a paper circle, for an icon slotted
  into "handle", that turns ember while the comparison is hovered, focused
  or dragged.
*/
export default css`
  :host {
    border: var(--border);
    border-radius: var(--radius);
    box-shadow: var(--shadow);
    color: var(--ink);
    cursor: ew-resize;
    font-family: var(--font-body);
    user-select: none;
  }

  :host([orientation='horizontal']) {
    cursor: ns-resize;
  }

  [part~='divider'] {
    background-color: var(--paper);
    box-shadow:
      1px 0 0 var(--ink),
      -1px 0 0 var(--ink);
    inline-size: 4px;
  }

  :host([orientation='horizontal']) [part~='divider'] {
    block-size: 4px;
    box-shadow:
      0 1px 0 var(--ink),
      0 -1px 0 var(--ink);
    inline-size: auto;
  }

  [part~='handle'] {
    align-items: center;
    background-color: var(--paper);
    block-size: 2.5rem;
    border: var(--border);
    border-radius: 50%;
    display: flex;
    font-size: 1.25rem;
    inline-size: 2.5rem;
    justify-content: center;
    line-height: 1;
    transition:
      background-color 100ms,
      color 100ms;
  }

  :host([orientation='horizontal']) [part~='handle'] {
    rotate: 90deg;
  }

  :host(:hover) [part~='handle'],
  :host(:state(dragging)) [part~='handle'] {
    background-color: var(--ember);
    color: var(--paper);
  }

  [part~='handle'][part~='focus-visible'] {
    background-color: var(--ember);
    color: var(--paper);
    outline: 3px solid var(--ember);
    outline-offset: 2px;
  }

  :host(:state(disabled)) {
    cursor: not-allowed;
  }

  :host(:state(disabled)) [part~='handle'],
  :host(:state(disabled):hover) [part~='handle'] {
    background-color: var(--chalk);
    color: var(--ash);
  }

  @media (prefers-reduced-motion: reduce) {
    [part~='handle'] {
      transition: none;
    }
  }
`;
