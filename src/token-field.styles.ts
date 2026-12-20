import { css } from 'lit';
import visuallyHidden from './library/visually-hidden.js';

export default [
  css`
    /*
      Functional, not visual. A hidden label still names the field, so it's
      hidden visually rather than removed.
    */
    ${visuallyHidden(":host([hide-label]) [part~='label']")}
  `,
  css`
    /*
      Functional, not visual. The textarea sits on its copy of the text, in the
      same cell, so each token's highlight is behind its text. The copy is in
      the flow and the textarea stretches to it, so the field grows with the
      text, rather than the textarea scrolling away from its copy. The border
      and padding are the field's, which a design styles, so the two can't
      differ in either.
    */
    [part~='field'] {
      cursor: text;
      display: grid;
    }

    [part~='highlights'],
    [part~='textarea'] {
      background: none;
      border: 0;
      box-sizing: border-box;
      font: inherit;
      grid-area: 1 / 1;
      letter-spacing: inherit;
      line-height: inherit;
      margin: 0;
      min-inline-size: 0;
      overflow: hidden;
      overflow-wrap: break-word;
      padding: 0;
      tab-size: inherit;
      text-align: inherit;
      text-transform: none;
      white-space: pre-wrap;
      word-spacing: inherit;
    }

    /*
      Functional, not visual. The copy's text is only there to put the
      highlights where the textarea's text is, so it isn't drawn, whatever
      color a design gives a token. The textarea draws the text.
    */
    [part~='highlights'] {
      pointer-events: none;
      -webkit-text-fill-color: transparent;
      user-select: none;
    }

    [part~='textarea'] {
      color: inherit;
      outline: none;
      resize: none;
    }

    /*
      Functional, not visual. A filtered-out Option is hidden, which has to
      take it out of the layout and the accessibility tree. Its own "display:
      block" would otherwise win over "[hidden]".
    */
    ::slotted([hidden]) {
      display: none;
    }

    /*
      Functional, not visual. A popover in the top layer is centered in the
      viewport by the browser's own styles, nowhere near the query. These put
      the listbox beside what's being typed and keep it on screen, and nothing
      more. Its side and alignment are inline styles, from "placement",
      "align" and "offset". The anchor name is tree-scoped to this shadow root,
      so it can't collide with another.
    */
    [part~='query'] {
      anchor-name: --query;
    }

    [part~='listbox'] {
      inset: auto;
      margin: 0;
      position-anchor: --query;
      position-try-fallbacks: flip-block, flip-inline;
    }
  `,
];
