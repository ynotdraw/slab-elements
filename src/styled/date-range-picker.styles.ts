import { css } from 'lit';

/*
  On top of Date Picker's styles. The button sits inside the end input, at its
  end, as Date Picker's sits inside its one input. It's laid over the fields'
  bottom end corner, which is the end input's whether the inputs are side by
  side or wrapped one above the other.
*/
export default css`
  [part~='control'] {
    grid-template-columns: minmax(0, 1fr);
  }

  [part~='input'] {
    grid-area: auto;
    padding-inline-end: 0.75rem;

    &[part~='end'] {
      padding-inline-end: 3.25rem;
    }
  }

  [part~='fields'] {
    grid-area: 1 / 1;
  }

  [part~='button'] {
    align-self: end;
    grid-area: 1 / 1;
    justify-self: end;
    margin-block-end: 0.375rem;
  }

  /*
    As the styled Calendar draws a range: hatched while it's being picked, so
    the days don't read as chosen yet, then a band of chalk between its ends,
    which are ink like a single selected day.
  */
  [part~='calendar']::part(preview) {
    background-image: repeating-linear-gradient(
      -45deg,
      var(--chalk) 0 4px,
      transparent 4px 8px
    );
  }

  [part~='calendar']::part(selected),
  [part~='calendar']::part(selected):hover {
    background-color: var(--chalk);
    background-image: none;
    color: var(--ink);
    font-weight: 400;
  }

  [part~='calendar']::part(selected):focus-visible {
    outline-color: var(--ember);
  }

  [part~='calendar']::part(range-start),
  [part~='calendar']::part(range-end),
  [part~='calendar']::part(range-start):hover,
  [part~='calendar']::part(range-end):hover {
    background-color: var(--ink);
    color: var(--paper);
    font-weight: 600;
  }

  [part~='calendar']::part(range-start):focus-visible,
  [part~='calendar']::part(range-end):focus-visible {
    outline-color: currentcolor;
  }
`;
