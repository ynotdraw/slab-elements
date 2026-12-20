import { css } from 'lit';

/*
  A sidebar: no box of its own, and a sidebar's width at most, so it sits
  in whatever column a page gives it. Each item styles its own row.
*/
export default css`
  [part~='nav'] {
    color: var(--ink);
    font-family: var(--font-body);
    font-size: 0.9375rem;
    max-inline-size: 16rem;
  }

  [part~='list'] {
    display: grid;
    gap: 0.125rem;
    list-style: none;
    margin: 0;
    padding: 0;
  }
`;
