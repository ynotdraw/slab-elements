import {
  html,
  type CSSResultGroup,
  type CSSResultOrNative,
  type PropertyValues,
} from 'lit';
import { property } from 'lit/decorators.js';
import LitElement from './library/lit-element.js';
import slab from './library/version.js';
import required from './library/required.js';
import styles from './wizard.panel.styles.js';

/**
 * A Wizard Panel with no visual styles: one step's content, such as the
 * fields to fill in before moving on. The host is that content, so style it
 * directly.
 *
 * It's a group named by its `label`. Its Wizard sets `hidden` on it while it
 * isn't the current step, and focuses it when the user moves to it, so a
 * screenreader reads its name.
 *
 * @attr {string} label - Names the panel, which a screenreader reads when the user moves to it. Usually the same as its Step's label.
 *
 * @slot {Element | string} - The content
 */
export default class WizardPanel extends LitElement {
  /**
   * Names the panel, which a screenreader reads when the user moves to it.
   * Usually the same as its Step's label.
   */
  @property({ reflect: true })
  @required
  label?: string;

  /** @internal Which version of Slab this is, for debugging. Not public API. */
  @property({ reflect: true })
  readonly version: string = slab.version;

  override connectedCallback() {
    super.connectedCallback();

    // ARIA goes on attributes rather than on ElementInternals. Screenreaders
    // read both. But Playwright's role queries and ARIA snapshots, and Axe,
    // only read attributes, which would leave the ARIA untested.
    this.setAttribute('role', 'group');

    // Focusable from code, so its Wizard can move focus to it, but not in the
    // tab sequence, where the fields in it already are.
    if (!this.hasAttribute('tabindex')) {
      this.tabIndex = -1;
    }
  }

  override firstUpdated() {
    // Announced rather than left to "slotchange" because a panel whose
    // definition loads after its Wizard's upgrades in place, and an upgrade
    // isn't a change to the Wizard's child list.
    this.dispatchEvent(new Event('private-connected', { bubbles: true }));
  }

  override render() {
    return html`<slot>
      <!--
        The content
        @type {Element | string}
      -->
    </slot>`;
  }

  override updated(changes: PropertyValues<this>) {
    // `ariaLabel` sets the attribute, and removes it for `undefined`, which a
    // nullable string attribute takes as `null`.
    if (changes.has('label')) {
      this.ariaLabel = this.label as string | null;
    }
  }

  // Functional styles go in here rather than in `styles`, so a subclass that
  // sets its own `styles` keeps them.
  protected static override finalizeStyles(
    subclassStyles: CSSResultGroup = [],
  ): CSSResultOrNative[] {
    return super.finalizeStyles([styles, subclassStyles]);
  }
}
