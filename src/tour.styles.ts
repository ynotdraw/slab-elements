import { css } from 'lit';

export default [
  css`
    /*
      Functional, not visual. A popover in the top layer is centered in the
      viewport by the browser's own styles, which is where a step without an
      anchor goes. Beside an anchor, these put the dialog there and keep it on
      screen, and nothing more: the gap and the look are left to
      "::part(popover)". Its side and alignment are inline styles, from the
      step's "placement", "align" and "offset".
    */
    :host(:state(anchored)) [part~='popover'] {
      inset: auto;
      margin: 0;
      position-try-fallbacks: flip-block, flip-inline;
    }

    /*
      The highlight is laid over the current step's anchor, its implicit one,
      at the same size. "anchor()" insets don't find an implicit anchor in
      Chromium, so it's "position-area" and "anchor-size()". A popover's own
      styles give it a background, a border and padding, which would hide the
      anchor under it, so they're taken away, and it lets clicks through to
      what's under it. How it looks is left to "::part(highlight)".
    */
    [part~='highlight'] {
      background: none;
      block-size: anchor-size(height);
      border: 0;
      inline-size: anchor-size(width);
      margin: 0;
      overflow: visible;
      padding: 0;
      pointer-events: none;
      position-area: center;
    }
  `,
];
