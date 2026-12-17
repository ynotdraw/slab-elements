import { css } from 'lit';

export default css`
  /* A closed tooltip isn't displayed, so this runs each time it opens. */
  [part~='tooltip'] {
    animation: fade 120ms ease-out;
    background-color: var(--ink);
    border: 0;
    border-radius: 10px;
    box-shadow: var(--shadow-sm);
    color: var(--paper);
    font-family: var(--font-body);
    font-size: 0.8125rem;
    line-height: 1.4;
    margin: 0.5rem;
    max-inline-size: 18rem;
    padding: 0.4375rem 0.75rem;
  }

  @keyframes fade {
    from {
      opacity: 0;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    [part~='tooltip'] {
      animation: none;
    }
  }
`;
