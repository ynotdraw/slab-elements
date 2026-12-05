import { css } from 'lit';

export default css`
  :host {
    padding: 0.625rem 0.75rem;
    text-align: start;
    vertical-align: middle;
  }

  :host([row-header]) {
    font-weight: 600;
  }

  /* In a Data Grid, where a Cell takes focus. */
  :host(:focus-visible) {
    outline: 3px solid var(--ember);
    outline-offset: -3px;
  }
`;
