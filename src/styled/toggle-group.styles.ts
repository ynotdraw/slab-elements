import { css } from 'lit';

/*
  A segmented control: a tinted track, and the buttons on it. A pressed one
  is raised onto paper. The buttons style themselves.
*/
export default css`
  [part~='group'] {
    background-color: color-mix(in srgb, var(--ink) 7%, transparent);
    border-radius: 10px;
    display: flex;
    gap: 2px;
    inline-size: fit-content;
    padding: 2px;
  }

  :host([orientation='vertical']) [part~='group'] {
    flex-direction: column;
  }
`;
