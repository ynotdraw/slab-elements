import { css } from 'lit';

export default css`
  :host {
    padding: 0.625rem 0.75rem;
    text-align: start;
    vertical-align: middle;
  }

  :host([row-header]) {
    font-weight: 600;
  }

  /* In a Data Grid, where a Cell takes focus. */
  :host(:focus-visible) {
    outline: 3px solid var(--ember);
    outline-offset: -3px;
  }

  /*
    In a Table whose rows nest, a step in for each row a row's in, and a
    chevron that turns to point down at a row's children once it's expanded,
    like Navigation Tree's. Each is as tall as a line of text and aligned to
    its top, so the text beside them lines up with the row's other Cells.
  */
  [part~='indent'],
  [part~='toggle-placeholder'] {
    block-size: 1lh;
    display: inline-block;
    inline-size: 1.5rem;
    vertical-align: top;
  }

  [part~='toggle'] {
    align-items: center;
    background-color: transparent;
    block-size: 1lh;
    border: 0;
    border-radius: 6px;
    color: inherit;
    cursor: pointer;
    display: inline-flex;
    font: inherit;
    inline-size: 1.5rem;
    justify-content: center;
    padding: 0;
    vertical-align: top;

    &:hover {
      background-color: color-mix(in srgb, var(--ink) 7%, transparent);
    }

    &:focus-visible {
      outline: 3px solid var(--ember);
      outline-offset: -3px;
    }
  }

  [part~='toggle'],
  [part~='toggle-placeholder'] {
    margin-inline-end: 0.375rem;
  }

  /* The marker's text is swapped for a chevron, a corner of border. */
  [part~='marker'] {
    align-items: center;
    block-size: 1rem;
    display: flex;
    font-size: 0;
    inline-size: 1rem;
    justify-content: center;

    &::before {
      block-size: 0.375rem;
      border-block-end: 1.5px solid var(--ash);
      border-inline-end: 1.5px solid var(--ash);
      content: '';
      inline-size: 0.375rem;
      rotate: -45deg;
      transition: rotate 150ms;
    }
  }

  :host(:state(expanded)) [part~='marker']::before {
    rotate: 45deg;
  }

  /* The chevron fades in and out while the row's children load. */
  :host(:state(busy)) [part~='marker'] {
    animation: busy 800ms ease-in-out infinite alternate;
  }

  @keyframes busy {
    to {
      opacity: 0.3;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    [part~='marker']::before {
      transition: none;
    }

    :host(:state(busy)) [part~='marker'] {
      animation: none;
      opacity: 0.5;
    }
  }
`;
