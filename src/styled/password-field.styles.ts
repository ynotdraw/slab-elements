import { css } from 'lit';

export default css`
  [part~='control'] {
    align-items: center;
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
  }

  /*
    An eye inside the input, at its end, struck through while the password
    shows. Its text is its accessible name, so it stays, at no size.
  */
  [part~='input'] {
    grid-area: 1 / 1 / 2 / 3;
    padding-inline-end: 3rem;
  }

  [part~='toggle-button'] {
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
      block-size: 1.125rem;
      content: '';
      inline-size: 1.125rem;
      inset: 0;
      margin: auto;
      mask: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 20 20'%3E%3Cpath d='M1.5 10S4.5 4 10 4s8.5 6 8.5 6-3 6-8.5 6S1.5 10 1.5 10z' fill='none' stroke='black' stroke-width='1.75'/%3E%3Ccircle cx='10' cy='10' r='2.75' fill='black'/%3E%3C/svg%3E")
        center / contain no-repeat;
      position: absolute;
    }
  }

  :host(:state(revealed)) [part~='toggle-button']::before {
    mask-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 20 20'%3E%3Cpath d='M1.5 10S4.5 4 10 4s8.5 6 8.5 6-3 6-8.5 6S1.5 10 1.5 10z' fill='none' stroke='black' stroke-width='1.75'/%3E%3Ccircle cx='10' cy='10' r='2.75' fill='black'/%3E%3Cpath d='M3 17L17 3' stroke='black' stroke-width='1.75' stroke-linecap='round'/%3E%3C/svg%3E");
  }

  @media (prefers-reduced-motion: reduce) {
    [part~='toggle-button'] {
      transition: none;
    }
  }
`;
