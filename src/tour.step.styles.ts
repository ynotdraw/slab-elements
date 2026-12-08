import { css } from 'lit';

export default [
  css`
    /*
      Functional, not visual. \`hidden\` is how a Tour hides the steps it isn't
      showing, and a \`display\` given to the host would otherwise win over it.
      Important, as Tabs Panel's is, so neither a subclass nor a consumer can
      show a step that isn't the current one.
    */
    :host([hidden]) {
      display: none !important;
    }
  `,
];
