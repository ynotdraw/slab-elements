import { css } from 'lit';

export default css`
  :host {
    border: 1px solid transparent;
    border-block-end: 0;
    border-radius: 10px 10px 0 0;
    color: var(--ash);
    cursor: pointer;
    font-family: var(--font-body);
    font-size: 0.9375rem;
    font-weight: 500;
    margin-block-end: -1px;
    padding: 0.5rem 1.125rem;
    transition:
      background-color 100ms,
      color 100ms;
  }

  :host(:hover) {
    background-color: color-mix(in srgb, var(--ink) 5%, transparent);
    color: var(--ink);
  }

  :host(:focus-visible) {
    outline: 3px solid var(--ember);
    outline-offset: -3px;
  }

  /*
    The ring is inside the Tab, so on a selected one it's on ink, where ember
    falls short of 3:1 in the dark. The text's color always has the contrast.
  */
  :host(:state(selected):focus-visible) {
    outline-color: currentcolor;
  }

  :host(:state(selected)) {
    background-color: var(--paper);
    border-color: var(--line);
    box-shadow: inset 0 3px 0 var(--ember);
    color: var(--ink);
    font-weight: 600;
  }

  :host(:state(disabled)) {
    background-color: transparent;
    color: var(--ash);
    cursor: not-allowed;
    text-decoration: line-through;
  }

  @media (prefers-reduced-motion: reduce) {
    :host {
      transition: none;
    }
  }
`;
