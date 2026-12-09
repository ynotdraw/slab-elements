import { css } from 'lit';

export default css`
  /*
    Functional, not visual. The button and the viewport share a row, and the
    viewport takes what the button leaves it, however long the track is.
  */
  :host {
    display: flex;
  }

  /*
    Clipped, so only what's in it is seen. "overflow: hidden" rather than
    "clip", so focusing something in it from the keyboard still scrolls that
    into view.
  */
  [part~='viewport'] {
    flex: 1 1 0;
    min-inline-size: 0;
    overflow: hidden;
  }

  /*
    As long as what's slotted and its copies, end to end, so it never wraps
    or shrinks them to fit. Its content box is what one copy is measured
    from, so it stays one however a page's styles size boxes.
  */
  [part~='track'] {
    box-sizing: content-box !important;
    display: flex;
    inline-size: max-content;
  }

  /*
    A vertical marquee is as tall as the host, not its track, so the track's
    length never decides how many copies fill it.
  */
  :host([orientation='vertical']) [part~='viewport'] {
    contain: size;
  }

  :host([orientation='vertical']) [part~='track'] {
    flex-direction: column;
    inline-size: auto;
  }
`;
