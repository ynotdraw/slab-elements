import { css } from 'lit';

export default css`
  [part~='mark'] {
    background-color: color-mix(in srgb, var(--ember) 35%, transparent);
    border-radius: 2px;
    color: inherit;
  }

  /*
    Forced colors replace the mix with the page's background, which would
    leave a match looking like the rest of the text, so it takes the system's
    own colors for marked text.
  */
  @media (forced-colors: active) {
    [part~='mark'] {
      background-color: Mark;
      color: MarkText;
    }
  }
`;
