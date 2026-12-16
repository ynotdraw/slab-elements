import { css } from 'lit';

/*
  Text Field's label and description, around a bordered pad with a line to
  sign on, and Search Field's clear button beside the description.
*/
export default css`
  :host {
    color: var(--ink);
    column-gap: 1rem;
    display: grid;
    font-family: var(--font-body);
    grid-template-columns: minmax(0, 1fr) auto;
    max-inline-size: 30rem;
    row-gap: 0.375rem;
  }

  [part~='label'] {
    font-family: var(--font-display);
    font-size: 1.0625rem;
    font-weight: 600;
    grid-column: 1 / -1;
  }

  :host(:state(required)) [part~='label']::after {
    color: var(--ember-deep);
    content: ' *' / '';
  }

  /*
    The line to sign on, a quarter of the way up, drawn as a background so
    it's never part of the drawing.
  */
  [part~='pad'] {
    background:
      linear-gradient(var(--ash), var(--ash)) no-repeat 1.5rem 75% /
        calc(100% - 3rem) 1px,
      var(--paper);
    block-size: 10rem;
    border: var(--border);
    box-shadow: 3px 3px 0 var(--ink);
    box-sizing: border-box;
    cursor: crosshair;
    grid-column: 1 / -1;
    transition: box-shadow 100ms;
  }

  /* The outline is transparent rather than gone, for forced colors. */
  [part~='pad']:focus-visible {
    box-shadow: 4px 4px 0 var(--steel);
    outline: 2px solid transparent;
  }

  :host(:state(error)) [part~='pad'] {
    border-color: var(--ember-deep);
  }

  :host(:state(disabled)) [part~='pad'],
  :host(:state(readonly)) [part~='pad'] {
    background-color: var(--chalk);
    cursor: default;
  }

  :host(:state(disabled)) [part~='pad'] {
    border-style: dashed;
    cursor: not-allowed;
  }

  [part~='description'] {
    color: var(--ash);
    font-size: 0.875rem;
    grid-column: 1;
    grid-row: 3;
  }

  :host(:state(error)) [part~='description'] {
    color: var(--ember-deep);
    font-weight: 600;
  }

  [part~='clear'] {
    align-self: start;
    background-color: var(--paper);
    border: var(--border);
    border-radius: 0;
    box-shadow: 3px 3px 0 var(--ink);
    color: inherit;
    cursor: pointer;
    font-family: var(--font-mono);
    font-size: 0.8125rem;
    grid-column: 2;
    grid-row: 3;
    letter-spacing: 0.06em;
    padding: 0.375rem 0.75rem;
    text-transform: uppercase;
    transition:
      background-color 100ms,
      box-shadow 100ms,
      translate 100ms;

    &:hover:enabled {
      background-color: var(--chalk);
    }

    &:focus-visible {
      box-shadow: 4px 4px 0 var(--steel);
      outline: 2px solid transparent;
      translate: -2px -2px;
    }

    &:disabled {
      border-style: dashed;
      box-shadow: none;
      color: var(--ash);
      cursor: not-allowed;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    [part~='pad'],
    [part~='clear'] {
      transition: none;
    }
  }
`;
