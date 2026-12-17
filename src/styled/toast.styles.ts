import { css } from 'lit';

/*
  Only while it's open. A dismissed toast's region is hidden visually, and
  padding or a border here would give it size again.
*/
export default css`
  :host(:state(open)) [part~='region'] {
    align-items: center;
    animation: rise 200ms ease-out;
    backdrop-filter: blur(12px);
    background-color: color-mix(in srgb, var(--ink) 92%, transparent);
    border: 0;
    border-radius: 16px;
    box-shadow: var(--shadow);
    color: var(--paper);
    display: flex;
    font-family: var(--font-body);
    font-size: 0.9375rem;
    gap: 0.75rem;
    inset: auto 1.5rem 1.5rem auto;
    margin: 0;
    max-inline-size: min(24rem, 100% - 3rem);
    padding: 0.875rem 1.25rem 0.875rem 1rem;
    position: fixed;
  }

  /* An ember dot at its start. */
  :host(:state(open)) [part~='region']::before {
    background-color: var(--ember);
    block-size: 0.5rem;
    border-radius: 50%;
    content: '';
    flex-shrink: 0;
    inline-size: 0.5rem;
  }

  @keyframes rise {
    from {
      opacity: 0;
      scale: 0.96;
      translate: 0 0.75rem;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    :host(:state(open)) [part~='region'] {
      animation: none;
    }
  }
`;
