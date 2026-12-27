import { css } from 'lit';

/*
  The whole viewport, nearly black in either color scheme, so the image is
  what stands out. The label and the toolbar share a row across the top, and
  the image fills the rest, with round Previous and Next buttons over its
  sides. The buttons don't show their text, which is still their names: each
  is drawn as an icon, a chevron, a plus, a minus or a cross. The images scroll
  into place, snapping to each one, and glide as they zoom, unless the user
  prefers reduced motion.
*/
export default css`
  [part~='dialog'] {
    animation: fade 200ms ease-out;

    /*
      Not tokens. It's dark in the light as well as in the dark, so its colors
      are the dark scheme's.
    */
    background-color: rgb(18 17 16 / 97%);
    block-size: 100dvh;
    border: 0;
    box-sizing: border-box;
    color: #f4f1ec;
    font-family: var(--font-body);
    grid-template:
      'label toolbar' auto
      'stage stage' minmax(0, 1fr)
      / minmax(0, 1fr) auto;
    inline-size: 100vw;
    inset: 0;
    margin: 0;
    max-block-size: none;
    max-inline-size: none;
    padding: 0;
    position: fixed;

    &::backdrop {
      background-color: transparent;
    }
  }

  :host(:state(open)) [part~='dialog'] {
    display: grid;
  }

  [part~='label'] {
    align-self: center;
    font-family: var(--font-display);
    font-size: 1.125rem;
    font-weight: 600;
    grid-area: label;
    overflow: hidden;
    padding: 0.75rem 1.25rem;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  [part~='toolbar'] {
    align-items: center;
    display: flex;
    gap: 0.5rem;
    grid-area: toolbar;
    padding: 0.75rem 1rem;
  }

  [part~='counter'] {
    color: #a8a19a;
    font-size: 0.9375rem;
    font-variant-numeric: tabular-nums;
    margin-inline-end: 0.5rem;
  }

  [part~='stage'] {
    cursor: zoom-in;
    grid-area: stage;
  }

  :host(:state(zoomed)) [part~='stage'] {
    cursor: grab;
  }

  :host(:state(dragging)) [part~='stage'] {
    cursor: grabbing;
  }

  /* What isn't an image scrolls, and its text can be selected. */
  [part~='scrollable'] {
    cursor: auto;

    &:focus-visible {
      outline: 3px solid var(--ember);
    }
  }

  /* Room at the sides for Previous and Next, and less of it on a phone. */
  [part~='slide'] {
    box-sizing: border-box;
    padding: 0 clamp(0.75rem, 6vw, 5rem) 1.5rem;
  }

  ::slotted(*) {
    border-radius: 4px;
  }

  [part~='zoom-out'],
  [part~='zoom-in'],
  [part~='close'],
  [part~='previous'],
  [part~='next'] {
    background-color: rgb(255 255 255 / 12%);
    block-size: 2.75rem;
    border: 0;
    border-radius: 50%;
    color: inherit;
    cursor: pointer;
    display: grid;
    font-size: 0;
    inline-size: 2.75rem;
    padding: 0;
    place-items: center;
    transition: background-color 100ms;

    &:hover {
      background-color: rgb(255 255 255 / 22%);
    }

    &:focus-visible {
      outline: 3px solid var(--ember);
      outline-offset: 2px;
    }
  }

  /*
    At either end, and as far in or out as it goes, the buttons are
    "aria-disabled" rather than disabled, so they keep focus. They're dimmed
    from Lightbox's states.
  */
  :host(:not(:state(zoomed))) [part~='zoom-out'],
  :host(:state(max-zoom)) [part~='zoom-in'],
  :host(:state(first)) [part~='previous'],
  :host(:state(last)) [part~='next'] {
    cursor: default;
    opacity: 0.35;
  }

  /* A minus, and a plus that's the minus with a bar across it. */
  [part~='zoom-out'],
  [part~='zoom-in'] {
    background-image: linear-gradient(currentcolor, currentcolor);
    background-position: center;
    background-repeat: no-repeat;
    background-size: 1rem 2px;
  }

  [part~='zoom-in'] {
    background-image:
      linear-gradient(currentcolor, currentcolor),
      linear-gradient(currentcolor, currentcolor);
    background-size:
      1rem 2px,
      2px 1rem;
  }

  /*
    A cross, and a chevron that points left. Drawn as images rather than with
    "::before", which would be laid out beside the button's hidden text
    rather than in its middle.
  */
  [part~='close'] {
    background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 18 18'%3E%3Cpath d='M2 2l14 14M16 2L2 16' stroke='%23f4f1ec' stroke-width='2'/%3E%3C/svg%3E");
    background-position: center;
    background-repeat: no-repeat;
    background-size: 1.125rem;
  }

  [part~='previous'],
  [part~='next'] {
    background-color: rgb(0 0 0 / 45%);
    background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 18 18'%3E%3Cpath d='M11.5 3l-6 6 6 6' fill='none' stroke='%23f4f1ec' stroke-width='2'/%3E%3C/svg%3E");
    background-position: center;
    background-repeat: no-repeat;
    background-size: 1.125rem;
    block-size: 3rem;
    inline-size: 3rem;
    inset-block-start: 50%;
    position: absolute;
    translate: 0 -50%;

    &:hover {
      background-color: rgb(0 0 0 / 65%);
    }
  }

  [part~='previous'] {
    inset-inline-start: 1rem;
  }

  [part~='next'] {
    inset-inline-end: 1rem;
  }

  /* The next chevron points right, and both point the other way in RTL. */
  [part~='next'],
  :host(:dir(rtl)) [part~='previous'] {
    scale: -1 1;
  }

  :host(:dir(rtl)) [part~='next'] {
    scale: 1;
  }

  /*
    Glides as it zooms, but follows the pointer exactly while it's panned or
    pinched.
  */
  @media (prefers-reduced-motion: no-preference) {
    :host(:not(:state(dragging))) [part~='image'] {
      transition: transform 250ms ease-out;
    }
  }

  @keyframes fade {
    from {
      opacity: 0;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    [part~='dialog'] {
      animation: none;
    }
  }
`;
