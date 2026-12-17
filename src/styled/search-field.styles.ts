import { css } from 'lit';

export default css`
  [part~='control'] {
    align-items: center;
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
  }

  /* Safari rounds a search input's corners unless it's told not to. */

  /*
    A magnifying glass at its start, drawn with a mask so it takes the
    secondary text color.
  */
  [part~='input'] {
    appearance: none;
    grid-area: 1 / 1 / 2 / 3;
    padding-inline: 2.5rem 3rem;

    &::-webkit-search-cancel-button {
      appearance: none;
    }
  }

  [part~='control']::before {
    background-color: var(--ash);
    block-size: 1rem;
    content: '';
    grid-area: 1 / 1;
    inline-size: 1rem;
    margin-inline-start: 0.875rem;
    mask: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16'%3E%3Ccircle cx='7' cy='7' r='5' fill='none' stroke='black' stroke-width='2'/%3E%3Cpath d='M11 11l3.5 3.5' stroke='black' stroke-width='2' stroke-linecap='round'/%3E%3C/svg%3E")
      center / contain no-repeat;
    pointer-events: none;
    position: relative;
    z-index: 1;
  }

  /*
    An x inside the input, at its end. Its text is its accessible name, so it
    stays, at no size.
  */
  [part~='clear-button'] {
    align-self: center;
    background-color: transparent;
    block-size: 2.25rem;
    border: 0;
    border-radius: 8px;
    color: inherit;
    cursor: pointer;
    display: grid;
    font-size: 0;
    grid-area: 1 / 2;
    inline-size: 2.25rem;
    margin-inline-end: 0.375rem;
    padding: 0;
    place-items: center;
    position: relative;
    transition:
      background-color 100ms,
      box-shadow 100ms,
      color 100ms;

    &:hover {
      background-color: color-mix(in srgb, var(--ink) 7%, transparent);
    }

    /*
      The outline is transparent rather than gone, so it still shows in forced
      colors, where box shadows don't.
    */
    &:focus-visible {
      box-shadow: var(--ring);
      outline: 2px solid transparent;
    }

    &:disabled {
      color: var(--ash);
      cursor: not-allowed;
    }

    &::before {
      background-color: currentcolor;
      block-size: 0.75rem;
      content: '';
      inline-size: 0.75rem;
      inset: 0;
      margin: auto;
      mask: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 12 12'%3E%3Cpath d='M2 2l8 8M10 2l-8 8' stroke='black' stroke-width='2' stroke-linecap='round'/%3E%3C/svg%3E")
        center / contain no-repeat;
      position: absolute;
    }

    @media (prefers-reduced-motion: reduce) {
      transition: none;
    }
  }
`;
