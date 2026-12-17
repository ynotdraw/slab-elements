import { css } from 'lit';

/*
  The links in the row are slotted in, so they're styled through
  "::slotted()". Each Item styles its own button to match.
*/
export default css`
  [part~='list'] {
    background-color: var(--paper);
    border: var(--border);
    border-radius: 999px;
    box-shadow: var(--shadow-sm);
    display: flex;
    flex-wrap: wrap;
    gap: 0.25rem;
    inline-size: fit-content;
    list-style: none;
    margin: 0;
    padding: 0.25rem;
  }

  ::slotted(a) {
    border-radius: 999px;
    color: var(--ink);
    display: block;
    font-family: var(--font-body);
    font-size: 0.9375rem;
    font-weight: 500;
    padding: 0.4375rem 0.875rem;
    text-decoration: none;
  }

  ::slotted(a:hover) {
    background-color: color-mix(in srgb, var(--ink) 7%, transparent);
  }

  ::slotted(a:focus-visible) {
    outline: 3px solid var(--ember);
    outline-offset: 2px;
  }

  ::slotted([aria-current='page']) {
    background-color: color-mix(in srgb, var(--ember) 14%, transparent);
    color: var(--ember-deep);
    font-weight: 600;
  }
`;
