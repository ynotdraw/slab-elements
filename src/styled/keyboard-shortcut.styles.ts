import { css } from 'lit';

/*
  Each key a small cap of chalk with a hairline, in the body's font rather than
  mono, so "Ctrl" and "⌘" sit at the same weight as the text beside them.
*/
export default css`
  [part~='keys'] {
    align-items: center;
    color: var(--ash);
    display: inline-flex;
    font-family: var(--font-body);
    font-size: 0.75rem;
    gap: 0.1875rem;
    white-space: nowrap;
  }

  [part~='key'] {
    background-color: var(--chalk);
    border: var(--border);
    border-radius: 0.3125rem;
    box-sizing: border-box;
    font: inherit;
    font-weight: 600;
    line-height: 1.25rem;
    min-inline-size: 1.25rem;
    padding: 0 0.3125rem;
    text-align: center;
  }

  :host([disabled]) [part~='keys'] {
    opacity: 0.6;
  }
`;
