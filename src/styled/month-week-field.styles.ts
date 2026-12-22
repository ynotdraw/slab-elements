import { css } from 'lit';

/*
  Shared by Month Field and Week Field: the two controls side by side, each
  with a small label of its own, and the select drawn like the input beside
  it.
*/
export default css`
  [part~='fields'] {
    display: grid;
    gap: 0.75rem;
    grid-template-columns: repeat(auto-fit, minmax(9rem, 1fr));
  }

  [part~='field'] {
    display: grid;
    gap: 0.25rem;
  }

  [part~='input-label'] {
    color: var(--ash);
    font-size: 0.8125rem;
    font-weight: 600;
  }

  /*
    The select's own chevron is the browser's, and sits wherever the browser
    puts it. It's drawn here instead, as two strokes of the text color, so it
    follows dark mode and forced colors.
  */
  [part~='month'],
  [part~='week'] {
    appearance: none;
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
    cursor: pointer;
    inline-size: 100%;
    min-inline-size: 0;
    padding-inline-end: 2.5rem;

    &:disabled {
      cursor: not-allowed;
    }
  }

  :host(:state(readonly)) [part~='month'],
  :host(:state(readonly)) [part~='week'] {
    cursor: default;
  }
`;
