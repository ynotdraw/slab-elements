import { css } from 'lit';

export default css`
  /*
    Functional, not visual. The media, then the controls. Full screen, the
    media takes the space the controls leave.
  */
  :host {
    display: block;
  }

  :host(:state(fullscreen)) {
    display: flex;
    flex-direction: column;
  }

  :host(:state(fullscreen)) ::slotted(video) {
    block-size: 100%;
    flex: 1 1 auto;
    inline-size: 100%;
    min-block-size: 0;
    object-fit: contain;
  }
`;
