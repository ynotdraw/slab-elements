import { css } from 'lit';

/*
  Each row is a rounded link, with a small button at its end for an item
  with children. An item without a link is its button, the whole width of
  the row. The current page is tinted ember, and the items it's in are in
  bold, so the way to it shows while they're collapsed.
*/
export default css`
  [part~='row'] {
    align-items: center;
    border-radius: 8px;
    display: flex;
    transition: background-color 100ms;

    &:hover {
      background-color: var(--chalk);
    }
  }

  [part~='link'],
  [part~='label'] {
    color: inherit;
    flex: 1;
    padding: 0.4375rem 0.75rem;
    text-decoration: none;
  }

  [part~='link'] {
    border-radius: 8px;

    &:focus-visible {
      outline: 3px solid var(--ember);
      outline-offset: -3px;
    }
  }

  [part~='label'] {
    color: var(--ash);
  }

  [part~='toggle'] {
    align-items: center;
    background-color: transparent;
    border: 0;
    border-radius: 8px;
    color: inherit;
    cursor: pointer;
    display: flex;
    flex-shrink: 0;
    font: inherit;
    justify-content: center;
    padding: 0;

    &:focus-visible {
      outline: 3px solid var(--ember);
      outline-offset: -3px;
    }
  }

  :host([href]) [part~='toggle'] {
    block-size: 2rem;
    inline-size: 2rem;

    &:hover {
      background-color: color-mix(in srgb, var(--ink) 7%, transparent);
    }
  }

  :host(:not([href])) [part~='toggle'] {
    flex: 1;
    justify-content: space-between;
    padding: 0.4375rem 0.75rem;
    text-align: start;
  }

  /*
    The marker's text is swapped for a chevron, a corner of border turned to
    point at the children.
  */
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

  :host(:state(current)) [part~='row'] {
    background-color: color-mix(in srgb, var(--ember) 14%, transparent);
    color: var(--ember-deep);
    font-weight: 600;
  }

  :host(:state(current-ancestor)) [part~='row'] {
    font-weight: 600;
  }

  [part~='group'] {
    border-inline-start: var(--border);
    display: grid;
    gap: 0.125rem;
    list-style: none;
    margin-block: 0.125rem;
    margin-inline: 1rem 0;
    padding-block: 0;
    padding-inline: 0.5rem 0;
  }

  @media (prefers-reduced-motion: reduce) {
    [part~='row'],
    [part~='marker']::before {
      transition: none;
    }
  }
`;
