import { html, type CSSResultGroup, type CSSResultOrNative } from 'lit';
import { property } from 'lit/decorators.js';
import { ifDefined } from 'lit/directives/if-defined.js';
import LitElement from './library/lit-element.js';
import slab from './library/version.js';
import assertSlot from './library/assert-slot.js';
import required from './library/required.js';
import styles from './button-group.styles.js';

/**
 * A button group with no visual styles: a `[role=group]` around buttons that
 * belong together, named by `label`, so a screenreader says what they're for
 * as it reaches them. There's no native element for a group of buttons, so
 * it's the ARIA role.
 *
 * Tab moves through each button as it would without the group, and the arrow
 * keys do nothing. For a set of controls that Tab reaches once, with the arrow
 * keys moving between them, use a Toolbar instead, and for buttons that stay
 * pressed, a Toggle Group.
 *
 * A split button is a Button Group of two: a `<button>` for the main action
 * and a Menu whose anchor is a second `<button>`, opening the other actions.
 * Name that second one with `aria-label`, since it's usually only an arrow.
 *
 * Style it through its part, and the buttons directly.
 *
 * @attr {string} label - Names the group, saying what its buttons are for.
 * @attr {'horizontal'|'vertical'} [orientation='horizontal'] - Which way the buttons run, for your styles to read. A group has no orientation in ARIA, so it changes nothing else.
 *
 * @slot {Element}
 *
 * @csspart group - The buttons, and any Menus they open
 */
export default class ButtonGroup extends LitElement {
  /**
   * Names the group, saying what its buttons are for.
   */
  @property({ reflect: true })
  @required
  label?: string;

  /**
   * Which way the buttons run, for your styles to read. A group has no
   * orientation in ARIA, so it changes nothing else.
   */
  @property({ reflect: true, useDefault: true })
  orientation: 'horizontal' | 'vertical' = 'horizontal';

  /** @internal Which version of Slab this is, for debugging. Not public API. */
  @property({ reflect: true })
  readonly version: string = slab.version;

  override render() {
    // ARIA goes on attributes rather than on ElementInternals. Screenreaders
    // read both. But Playwright's role queries and ARIA snapshots, and Axe,
    // only read attributes, which would leave the ARIA untested.
    return html`<div
      aria-label=${ifDefined(this.label)}
      part="group"
      role="group"
    >
      <!-- The buttons, and any Menus they open -->
      <slot ${assertSlot()}>
        <!-- @type {Element} -->
      </slot>
    </div>`;
  }

  // Functional styles go in here rather than in `styles`, so a subclass that
  // sets its own `styles` keeps them.
  protected static override finalizeStyles(
    subclassStyles: CSSResultGroup = [],
  ): CSSResultOrNative[] {
    return super.finalizeStyles([styles, subclassStyles]);
  }
}
