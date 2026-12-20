import { css } from 'lit';

/*
  The links are the consumer's own, slotted in, so they're styled through
  "::slotted()". Table of Contents marks the current one with "aria-current",
  and a rule down the inline start ties the links together, with the ones to
  sections within a section indented.
*/
export default css`
  [part~='list'],
  [part~='sublist'] {
    display: grid;
    gap: 0.125rem;
    list-style: none;
    margin: 0;
    padding: 0;
  }

  [part~='list'] {
    border-inline-start: var(--border);
    padding-inline-start: 0.5rem;
  }

  [part~='sublist'] {
    margin-block-start: 0.125rem;
    padding-inline-start: 0.875rem;
  }

  ::slotted(a) {
    border-radius: 8px;
    color: var(--ash);
    display: block;
    font-family: var(--font-body);
    font-size: 0.875rem;
    padding: 0.3125rem 0.625rem;
    text-decoration: none;
  }

  ::slotted(a:hover) {
    background-color: color-mix(in srgb, var(--ink) 7%, transparent);
    color: var(--ink);
  }

  ::slotted(a:focus-visible) {
    outline: 3px solid var(--ember);
    outline-offset: 2px;
  }

  ::slotted([aria-current='true']) {
    background-color: color-mix(in srgb, var(--ember) 14%, transparent);
    color: var(--ember-deep);
    font-weight: 600;
  }
`;
