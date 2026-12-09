import { css } from 'lit';

export default [
  css`
    /*
      Functional, not visual. A custom element is inline by default, and this
      lays its rows out as a "<tbody>" does.
    */
    :host {
      display: table-row-group;
    }
  `,
  css`
    /*
      Functional, not visual. In a "virtual" Table, its rows aren't laid out
      until the Table's defined and says which are, in case its definition
      loads after theirs. Important, so a "display" from a subclass or a page
      can't lay them out.
    */
    :host(:state(private-held)) ::slotted(*) {
      display: none !important;
    }
  `,
];
