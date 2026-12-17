import { css } from 'lit';

export default css`
  :host {
    display: inline-block;
    inline-size: 10rem;
  }

  /*
    Dark on light in both themes, since many scanners can't read a code whose
    colors are the other way around. Forced colors keep these too, for the
    same reason.
  */
  [part~='image'] {
    background-color: #fff;
    border: var(--border);
    border-radius: var(--radius);
    display: block;
    forced-color-adjust: none;
    inline-size: 100%;
  }

  [part~='modules'] {
    fill: #1c1c1c;
  }
`;
