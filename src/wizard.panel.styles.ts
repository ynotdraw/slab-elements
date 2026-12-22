import { css } from 'lit';

export default [
  css`
    /*
      Functional, not visual. A custom element is inline by default, and a
      panel holds blocks. \`hidden\` is how a Wizard hides a panel that isn't
      the current step, and a \`display\` given to the host would otherwise win
      over it: a subclass's or, since a page's styles beat \`:host\` ones, a
      consumer's. Important, as Tabs Panel's is, so neither can show a panel
      that isn't current.
    */
    :host {
      display: block;
    }

    :host([hidden]) {
      display: none !important;
    }
  `,
];
