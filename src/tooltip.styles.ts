import { css } from 'lit';

export default [
  css`
    /*
      Functional, not visual. A popover in the top layer is centered in the
      viewport by the browser's own styles, nowhere near its anchor. These put
      the tooltip beside its anchor and keep it on screen, and nothing more:
      the gap and the look are left to "::part(tooltip)". Its side and
      alignment are inline styles, from "placement", "align" and "offset".

      The anchor name is tree-scoped to this shadow root, so two tooltips on a
      page don't share it and a consumer's own anchor names can't collide with
      it.
    */
    ::slotted([slot='anchor']) {
      anchor-name: --anchor;
    }

    [part~='tooltip'] {
      inset: auto;
      margin: 0;
      position-anchor: --anchor;
      position-try-fallbacks: flip-block, flip-inline;
    }
  `,
];
