import { css } from 'lit';

/*
  A dashed outline with room inside for what's dropped, stacked in a column.
  It turns ember while something it would take is dragged, so the places it
  can go stand out, and fills with chalk, its outline solid, while that's
  over it.
*/
export default css`
  :host {
    color: var(--ink);
    font-family: var(--font-body);
  }

  [part~='zone'] {
    border: 2px dashed var(--ash);
    box-sizing: border-box;
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
    min-block-size: 100%;
    padding: 0.75rem;
    transition:
      background-color 100ms,
      border-color 100ms;
  }

  :host(:state(droppable)) [part~='zone'] {
    border-color: var(--ember);
  }

  :host(:state(over)) [part~='zone'] {
    background-color: var(--chalk);
    border-style: solid;
  }

  :host(:state(disabled)) [part~='zone'] {
    opacity: 0.5;
  }

  @media (prefers-reduced-motion: reduce) {
    [part~='zone'] {
      transition: none;
    }
  }
`;
