import { css } from 'lit';

export default css`
  /*
    The input and the select share a row, lined up along their bottom edges,
    since only the select has a small label above it.
  */
  [part~='fields'] {
    align-items: end;
    display: grid;
    gap: 0.75rem;
    grid-template-columns: repeat(auto-fit, minmax(13rem, 1fr));
  }

  [part~='time-zone-field'] {
    display: grid;
    gap: 0.25rem;
  }

  [part~='time-zone-label'] {
    color: var(--ash);
    font-size: 0.8125rem;
    font-weight: 600;
    letter-spacing: 0.04em;
    text-transform: uppercase;
  }

  /*
    The select's own chevron is the browser's, and sits wherever the browser
    puts it. It's drawn here instead, as two strokes of the text color, so it
    lines up with the input's calendar icon and follows dark mode and forced
    colors.
  */
  [part~='time-zone'] {
    appearance: none;
    background-color: var(--paper);
    background-image:
      linear-gradient(
        to top right,
        transparent calc(50% - 1px),
        currentcolor calc(50% - 1px) calc(50% + 1px),
        transparent calc(50% + 1px)
      ),
      linear-gradient(
        to top left,
        transparent calc(50% - 1px),
        currentcolor calc(50% - 1px) calc(50% + 1px),
        transparent calc(50% + 1px)
      );
    background-position:
      right 1.375rem center,
      right 1rem center;
    background-repeat: no-repeat;
    background-size: 0.375rem 0.375rem;
    block-size: 3rem;
    border: var(--border);
    border-radius: 0;
    box-shadow: 3px 3px 0 var(--ink);
    box-sizing: border-box;
    color: inherit;
    cursor: pointer;
    font: inherit;
    inline-size: 100%;
    min-inline-size: 0;
    padding-block: 0;
    padding-inline: 0.75rem 2.5rem;
    transition:
      border-color 100ms,
      box-shadow 100ms,
      translate 100ms;

    &:focus-visible {
      box-shadow: 4px 4px 0 var(--steel);
      outline: 2px solid transparent;
      translate: -2px -2px;
    }

    &:disabled {
      background-color: var(--chalk);
      border-style: dashed;
      box-shadow: none;
      color: var(--ash);
      cursor: not-allowed;
    }
  }

  :host(:state(readonly)) [part~='time-zone'] {
    border-style: solid;
    color: inherit;
    cursor: default;
  }

  @media (prefers-reduced-motion: reduce) {
    [part~='time-zone'] {
      transition: none;
    }
  }
`;
