import { css } from 'lit';

/*
  Text Field's look on the field around the text, rather than on the
  textarea, which has to keep the field's padding and border out of its own
  so its text stays on the tokens behind it. Tokens are an ember tint behind
  their text, and the listbox is Combobox's panel.
*/
export default css`
  [part~='field'] {
    background-color: var(--paper);
    border: var(--border);
    border-radius: var(--radius);
    box-sizing: border-box;
    line-height: 1.5;
    max-block-size: 16rem;
    min-block-size: 7rem;
    overflow-y: auto;
    padding: 0.625rem 0.75rem;
    transition:
      background-color 100ms,
      border-color 100ms,
      box-shadow 100ms;

    /*
      The outline is transparent rather than gone, so it still shows in forced
      colors, where box shadows don't.
    */
    &:focus-within {
      box-shadow: var(--ring);
      outline: 2px solid transparent;
    }
  }

  /* Text Field's look is the field's, so none of it is the textarea's. */
  [part~='textarea'] {
    background: none;
    block-size: auto;
    border: 0;
    border-radius: 0;
    min-block-size: 0;
    padding: 0;
    resize: none;
    transition: none;

    &:focus-visible {
      box-shadow: none;
    }

    &:disabled {
      background: none;
    }
  }

  :host(:state(disabled)) [part~='field'] {
    background-color: var(--chalk);
    border-style: dashed;
    color: var(--ash);
    cursor: not-allowed;
  }

  :host(:state(readonly)) [part~='field'] {
    background-color: var(--chalk);
  }

  :host(:state(error)) [part~='field'] {
    border-color: var(--ember-deep);
  }

  /*
    A box shadow rather than padding, which would push the text out of line
    with the textarea's.
  */
  [part~='token'] {
    background-color: color-mix(in srgb, var(--ember) 16%, transparent);
    border-radius: 4px;
    box-shadow: 0 0 0 2px color-mix(in srgb, var(--ember) 16%, transparent);
  }

  [part~='query'] {
    text-decoration: underline dotted var(--ash);
    text-underline-offset: 0.2em;
  }

  [part~='listbox'] {
    animation: drop 150ms ease-out;
    background-color: var(--paper);
    border: var(--border);
    border-radius: 14px;
    box-shadow: var(--shadow);
    box-sizing: border-box;
    color: var(--ink);
    margin-block: 0.375rem;
    max-block-size: 18rem;
    min-inline-size: 14rem;
    overflow-y: auto;
    padding: 0.3125rem;
  }

  [part~='loading'] {
    color: var(--ash);
    padding: 0.5rem 0.75rem;
  }

  @keyframes drop {
    from {
      opacity: 0;
      translate: 0 -0.375rem;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    [part~='field'],
    [part~='listbox'] {
      animation: none;
      transition: none;
    }
  }
`;
