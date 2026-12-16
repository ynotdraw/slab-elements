import { css } from 'lit';

/*
  On top of Date Time Field's and Date Picker's: the time input sits under the
  Calendar, with a small label of its own like the time zone select's, and
  takes the input's look.
*/
export default css`
  [part~='time-field'] {
    border-block-start: var(--border);
    display: grid;
    gap: 0.25rem;
    margin-block-start: 1rem;
    padding-block-start: 1rem;
  }

  [part~='time-label'] {
    color: var(--ash);
    font-size: 0.8125rem;
    font-weight: 600;
    letter-spacing: 0.04em;
    text-transform: uppercase;
  }

  [part~='time'] {
    background-color: var(--paper);
    block-size: 3rem;
    border: var(--border);
    border-radius: 0;
    box-shadow: 3px 3px 0 var(--ink);
    box-sizing: border-box;
    color: inherit;
    font: inherit;
    padding: 0 0.75rem;
    transition:
      box-shadow 100ms,
      translate 100ms;

    /*
      The outline is transparent rather than gone, so it still shows in forced
      colors, where box shadows don't.
    */
    &:focus-visible {
      box-shadow: 4px 4px 0 var(--steel);
      outline: 2px solid transparent;
      translate: -2px -2px;
    }

    @media (prefers-reduced-motion: reduce) {
      transition: none;
    }
  }
`;
