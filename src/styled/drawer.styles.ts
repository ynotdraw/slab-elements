import { css } from 'lit';

/*
  Dialog's styles, then these, which move it to the page's end edge at full
  height, rounded on its open side. A non-modal one has no backdrop, so a soft
  shadow falls across the page instead. A modal one, opened with showModal(),
  keeps Dialog's backdrop.
*/
export default css`
  [part~='dialog'] {
    animation: slide 200ms ease-out;
    block-size: 100dvh;
    border-block: 0;
    border-end-end-radius: 0;
    border-inline-end: 0;
    border-start-end-radius: 0;
    box-shadow: -12px 0 40px rgb(0 0 0 / 14%);
    inline-size: min(26rem, 100% - 2rem);
    inset-block: 0;
    inset-inline: auto 0;
    margin: 0;
    max-block-size: none;
    position: fixed;

    /* Into place when a swipe is let go of, and with the pointer during one. */
    transition: translate 200ms ease-out;
  }

  :host(:state(swiping)) [part~='dialog'] {
    transition: none;
  }

  /*
    A bottom sheet, the whole width of the page and only as tall as it needs,
    with a grip at the top that says it can be swiped.
  */
  :host([swipe-direction='down']) [part~='dialog'] {
    animation-name: rise-from-bottom;
    block-size: auto;
    border-block-start: 1px solid var(--line);
    border-end-end-radius: 0;
    border-end-start-radius: 0;
    border-inline: 0;
    border-start-end-radius: 20px;
    border-start-start-radius: 20px;
    box-shadow: 0 -12px 40px rgb(0 0 0 / 14%);
    inline-size: 100%;
    inset: auto 0 0;
    max-block-size: calc(100dvh - 2rem);
    max-inline-size: none;
    padding-block-start: 1.5rem;

    &::before {
      background-color: var(--ink);
      block-size: 0.3125rem;
      border-radius: 1rem;
      content: '';
      inline-size: 3rem;
      inset-block-start: 0.5rem;
      inset-inline-start: calc(50% - 1.5rem);
      opacity: 0.4;
      position: absolute;
    }
  }

  @keyframes slide {
    from {
      opacity: 0;
      translate: 1.5rem 0;
    }
  }

  @keyframes rise-from-bottom {
    from {
      translate: 0 100%;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    [part~='dialog'] {
      animation: none;
      transition: none;
    }
  }
`;
