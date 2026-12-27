import { html, type CSSResultGroup, type CSSResultOrNative } from 'lit';
import { createRef, ref } from 'lit/directives/ref.js';
import { property } from 'lit/decorators.js';
import { when } from 'lit/directives/when.js';
import LitElement from './library/lit-element.js';
import { inBrowser, onServer } from './library/server-only.js';
import slab from './library/version.js';
import AriaForwarding from './library/aria-forwarding.js';
import LabelSlotController from './library/label-slot.js';
import required from './library/required.js';
import styles from './disclosure.styles.js';

/**
 * A disclosure with no visual styles, around a native `<details>`, so it
 * opens, closes, and is read the way one is.
 *
 * Nearly everything is the platform's. Enter and Space toggle it, find-in-page
 * opens it to reveal a match, and its marker is the browser's until a design
 * replaces it through `::part(summary)`. What Disclosure adds is a label, an
 * `open` kept in step with the `<details>` however it was toggled, and a
 * "toggle" event from the host.
 *
 * `name` is passed to the `<details>`, but a name only groups `<details>` in
 * the same tree, and each Disclosure's is in a shadow root of its own. So two
 * Disclosures with the same `name` don't close each other. Grouping them is
 * Accordion's job.
 *
 * The `label` slot takes elements in place of the label's text, for a design
 * that puts a count beside it or a second line under it. A `<summary>` is a
 * button to assistive technology, and a button's name is flattened to text, so
 * all of it is read as the name. When it has no text, as an icon on its own
 * doesn't, `label` is the name. Keep anything that's a control of its own out
 * of it.
 *
 * Set `heading-level` to make the label a heading of that level, as the APG's
 * accordion puts each header in one, so screenreader users can jump between
 * Disclosures by heading. The heading goes inside the `<summary>`, since a
 * `<summary>` has to be the `<details>`'s first child. Most screenreaders read
 * it as a heading there, though some read only the `<summary>`'s button.
 *
 * @attr {string} label - Names it. It's the accessible name, and the visible label where there is one.
 * @attr {1|2|3|4|5|6} [heading-level] - Makes the label a heading of this level, from 1 to 6.
 * @attr {string} [name=''] - Groups it with every other Disclosure of the same name, so opening one closes the rest, as a native `<details>`'s `name` does.
 * @attr {boolean} [open=false] - Whether it's open. Set it to open or close it.
 *
 * @slot {Element | string}
 * @slot {Element | string} [label] - The label, in place of the text of label. Its text is the accessible name, or label is when it has none, as an icon doesn't.
 *
 * @csspart content - The content revealed when open
 * @csspart details - The label, and the control that toggles the content
 *
 * @cssstate open - While it's open.
 *
 * @fires {ToggleEvent} toggle - When it opens or closes, as a `ToggleEvent` with `oldState` and `newState` that doesn't bubble, as a popover's does.
 */
export default class Disclosure extends LitElement {
  static override shadowRootOptions: ShadowRootInit = {
    ...LitElement.shadowRootOptions,
    delegatesFocus: true,
  };

  /**
   * Makes the label a heading of this level, from 1 to 6.
   */
  @property({ attribute: 'heading-level', reflect: true, type: Number })
  headingLevel?: 1 | 2 | 3 | 4 | 5 | 6;

  @property({ reflect: true })
  @required
  label?: string;

  @property({ reflect: true, useDefault: true })
  name = '';

  @property({ reflect: true, type: Boolean })
  open = false;

  /** @internal Which version of Slab this is, for debugging. Not public API. */
  @property({ reflect: true })
  readonly version: string = slab.version;

  override click() {
    this.#summaryElementRef.value?.click();
  }

  override focus(options?: FocusOptions) {
    this.#summaryElementRef.value?.focus(options);
  }

  override render() {
    return html`<details
      .name=${this.name}
      part="details"
      ?open=${onServer(this.open)}
      .open=${inBrowser(this.open)}
      @toggle=${this.#onToggle}
    >
      <summary part="summary" ${ref(this.#summaryElementRef)}>
        <!-- The label, and the control that toggles the content -->
        ${
          this.#headingLevel
            ? // A `<span>` with a role rather than an `<h2>` and so on, which
              // would bring the browser's heading styles with it.
              html`<span aria-level=${this.#headingLevel} role="heading"
                >${this.#renderLabel()}</span
              >`
            : this.#renderLabel()
        }
      </summary>

      <div part="content">
        <!-- The content revealed when open -->
        <slot>
          <!-- @type {Element | string} -->
        </slot>
      </div>
    </details>`;
  }

  override updated() {
    if (this.open) {
      this.#internals.states.add('open');
    } else {
      this.#internals.states.delete('open');
    }
  }

  // Functional styles go in here rather than in `styles`, so a subclass that
  // sets its own `styles` keeps them.
  protected static override finalizeStyles(
    subclassStyles: CSSResultGroup = [],
  ): CSSResultOrNative[] {
    return super.finalizeStyles([styles, subclassStyles]);
  }

  constructor() {
    super();
    this.#internals = this.attachInternals();
  }

  // A consumer's `aria-*`, and Tooltip's, Popover's and Menu's, on the host.
  // It does its work through the host's lifecycle, so nothing calls it.
  // eslint-disable-next-line no-unused-private-class-members
  #ariaForwarding = new AriaForwarding(this, {
    target: () => this.#summaryElementRef.value,
  });

  #internals: ElementInternals;

  #labelSlot = new LabelSlotController(this);

  #summaryElementRef = createRef<HTMLElement>();

  // `undefined` for anything that isn't a heading level, rather than a
  // heading of no level.
  get #headingLevel() {
    const level = this.headingLevel ?? 0;

    return Number.isInteger(level) && level >= 1 && level <= 6
      ? level
      : undefined;
  }

  // "toggle" fires however the `<details>` changed: a click, a key,
  // find-in-page, another `<details>` of the same `name` opening, or `open`
  // being set. So it's the one place `open` is synced from and the one place
  // the host's event is dispatched from. Like the original, it's dispatched
  // after the fact, and a string of changes in one task is coalesced into one.
  //
  // The original neither bubbles nor composes, so it never leaves the shadow
  // root and there's nothing to stop. The host's does both, so an Accordion
  // can hear its Disclosures from above them.
  //
  // A Disclosure or a Tree Item inside the content dispatches its own, which
  // bubbles to here on its way up, and is about that one.
  #onToggle(event: ToggleEvent) {
    if (event.target !== event.currentTarget) {
      return;
    }

    this.open = event.newState === 'open';

    this.dispatchEvent(
      new ToggleEvent('toggle', {
        bubbles: true,
        composed: true,
        newState: event.newState,
        oldState: event.oldState,
      }),
    );
  }

  // The text is in a `<span>` because a `<slot>` has no box of its own, so a
  // test that finds the label by its text couldn't click it in every browser.
  #renderLabel() {
    return html`<slot name="label" @slotchange=${this.#labelSlot.onSlotChange}>
        <!--
        The label, in place of the text of label. Its text is the accessible name, or label is when it has none, as an icon doesn't.
        @type {Element | string}
      -->
        <span>${this.label}</span>
      </slot>

      ${when(
        this.#labelSlot.isUnnamed,
        () => html`<span data-test="label-name">${this.label}</span>`,
      )}`;
  }
}
