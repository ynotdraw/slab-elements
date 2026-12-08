import { css } from 'lit';

export default css`
  :host {
    color: var(--ink);
    font-family: var(--font-display);
    font-size: 2.5rem;
    font-variant-numeric: tabular-nums;
    font-weight: 600;
    line-height: 1;
  }

  :host(:state(ended)) {
    color: var(--ember-deep);
  }
`;
