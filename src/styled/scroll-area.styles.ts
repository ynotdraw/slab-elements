import { css } from 'lit';

/*
  The scrollbars are thin tracks over the viewport's edges, shown while it's
  hovered, focused or scrolled, and faded out a moment after. A thumb has a
  minimum size, so a long list's is still easy to grab, and darkens while
  it's hovered or dragged. The viewport is padded where the scrollbars sit, so
  they never cover what's in it.
*/
export default css`
  :host {
    background-color: var(--paper);
    border: var(--border);
    border-radius: var(--radius);
    box-shadow: var(--shadow);
    color: var(--ink);
    font-family: var(--font-body);
  }

  [part~='viewport'] {
    outline: none;

    &:focus-visible {
      outline: 3px solid var(--ember);
      outline-offset: 2px;
    }
  }

  [part~='content'] {
    padding: 1rem;
  }

  :host(:state(overflow-y)) [part~='content'] {
    padding-inline-end: 1.5rem;
  }

  :host(:state(overflow-x)) [part~='content'] {
    padding-block-end: 1.5rem;
  }

  [part~='scrollbar'] {
    /* A border, not padding, insets the thumb, since it moves in the padding box. */
    border: 3px solid transparent;
    box-sizing: border-box;
    opacity: 0;
    transition: opacity 300ms 500ms;

    &[part~='vertical'] {
      inline-size: 0.75rem;
    }

    &[part~='horizontal'] {
      block-size: 0.75rem;
    }
  }

  :host(:hover) [part~='scrollbar'],
  :host(:focus-within) [part~='scrollbar'],
  :host(:state(scrolling)) [part~='scrollbar'],
  :host(:state(dragging)) [part~='scrollbar'] {
    opacity: 1;
    transition-delay: 0s;
    transition-duration: 100ms;
  }

  /* Leaves the corner to the horizontal scrollbar while both are shown. */
  :host(:state(overflow-x)) [part~='scrollbar'][part~='vertical'] {
    inset-block-end: 0.75rem;
  }

  :host(:state(overflow-y)) [part~='scrollbar'][part~='horizontal'] {
    inset-inline-end: 0.75rem;
  }

  [part~='thumb'] {
    background-color: var(--ash);
    border-radius: 999px;
    cursor: default;
    transition: background-color 100ms;

    &[part~='vertical'] {
      min-block-size: 1.5rem;
    }

    &[part~='horizontal'] {
      min-inline-size: 1.5rem;
    }
  }

  [part~='thumb']:hover,
  :host(:state(dragging)) [part~='thumb'] {
    background-color: var(--ink);
  }

  @media (prefers-reduced-motion: reduce) {
    [part~='scrollbar'],
    [part~='thumb'] {
      transition: none;
    }
  }

  @media (forced-colors: active) {
    [part~='scrollbar'] {
      opacity: 1;
    }

    [part~='thumb'] {
      background-color: CanvasText;
    }
  }
`;
