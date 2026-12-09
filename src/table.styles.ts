import { css } from 'lit';

export default [
  css`
    /*
      Functional, not visual. A custom element is inline by default, and this
      lays out its Head, Body and Foot as a "<table>" does.
    */
    :host {
      display: table;
    }

    /*
      Functional, not visual. The Table is laid out as the table, so what's
      inside it isn't laid out at all.
    */
    [part~='scroller'],
    [part~='table'] {
      display: contents;
    }
  `,
  css`
    /*
      Functional, not visual. With "virtual", the scroller fills the Table,
      whose block size is left to the page, and the Head, Body and Foot are
      laid out as a table inside it, since a table can't scroll. Scroll
      anchoring is off because the spacers above the rows change size as they
      scroll, which it would otherwise answer by scrolling more.
    */
    :host([virtual]) {
      display: flex;
      flex-direction: column;

      [part~='scroller'] {
        display: block;
        flex: 1;
        min-block-size: 0;
        overflow: auto;
        overflow-anchor: none;
      }

      [part~='table'] {
        display: table;
      }
    }

    /*
      Functional, not visual. A "virtual" Table lays out none of its Head,
      Body and Foot until they and their rows are defined, since giving
      thousands of laid-out rows their shadow roots takes seconds.
    */
    :host(:state(private-pending)) ::slotted(:not([slot])) {
      display: none !important;
    }
  `,
];
