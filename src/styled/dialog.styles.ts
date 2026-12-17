import { css } from 'lit';

export default css`
  /*
    A closed dialog isn't displayed, so the animation runs again each time it
    opens.
  */
  [part~='dialog'] {
    animation: rise 200ms ease-out;
    background-color: var(--paper);
    border: 1px solid var(--line);
    border-radius: 20px;
    box-shadow: var(--shadow);
    box-sizing: border-box;
    color: var(--ink);
    font-family: var(--font-body);
    inline-size: min(32rem, 100% - 2rem);

    /*
      Where a modal one is already, in the top layer. A non-modal one isn't
      there, so it's fixed in the middle of the viewport too, rather than left
      where it is in the page, and raised over what's around it. Drawer's
      styles, which come after, put it at an edge instead.
    */
    inset: 0;
    line-height: 1.5;
    margin: auto;
    padding: 0 1.5rem 1.5rem;
    position: fixed;
    z-index: 1;

    &::backdrop {
      animation: fade 200ms ease-out;

      /*
        Not a token. A backdrop doesn't inherit custom properties from the
        dialog in every browser, but it does take its color scheme.
      */
      backdrop-filter: blur(6px);
      background-color: light-dark(rgb(28 28 28 / 30%), rgb(0 0 0 / 50%));
    }
  }

  /*
    The header. It's pulled out to the dialog's edges, which its padding would
    otherwise keep it from.
  */
  [part~='label'] {
    /*
      Ink in the light. In the dark, ink is the light color, so the header is
      the raised surface instead, rather than a bright bar.
    */
    color: var(--ink);
    font-family: var(--font-display);
    font-size: 1.375rem;
    font-weight: 600;
    margin-block-end: 0.5rem;
    padding-block-start: 1.5rem;
  }

  @keyframes rise {
    from {
      opacity: 0;
      translate: 0 1rem;
    }
  }

  @keyframes fade {
    from {
      opacity: 0;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    [part~='dialog'],
    [part~='dialog']::backdrop {
      animation: none;
    }
  }
`;
