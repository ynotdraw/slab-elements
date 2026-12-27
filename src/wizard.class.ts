import { html, type CSSResultGroup, type CSSResultOrNative } from 'lit';
import { property } from 'lit/decorators.js';
import LitElement from './library/lit-element.js';
import slab from './library/version.js';
import StringsController, { wizardStrings } from './library/strings.js';
import type Steps from './steps.class.js';
import WizardPanel from './wizard.panel.class.js';
import styles from './wizard.styles.js';

type Control = HTMLElement & {
  validity: ValidityState;
  willValidate: boolean;
  checkValidity(): boolean;
  reportValidity(): boolean;
};

// Native controls, and form-associated custom elements such as Slab's, which
// have the same validity API. A `<form>` has `reportValidity()` but no
// `willValidate`, and a `<fieldset>`'s `willValidate` is always false.
function isControl(element: Element): element is Control {
  return 'willValidate' in element && 'reportValidity' in element;
}

/**
 * A Wizard with no visual styles: a task of several steps, such as a checkout
 * or a sign-up, one Wizard Panel at a time, with Back and Next buttons. Next
 * checks the fields in the current panel first, and stays put while one is
 * invalid, as a form's submit button does.
 *
 * Put a Steps in the `steps` slot to show where the user is. The Wizard keeps
 * its `step` in step with its own, so the Steps' labels and the panels' are
 * yours to match. In a `navigable` Steps, a Step's button moves the Wizard
 * too, and going forward checks every panel along the way.
 *
 * `step` is the current panel, from 1. Back, Next and a Step's button move it,
 * move focus to the new panel and dispatch "change". `next()` and `previous()`
 * move it from code, without checking or dispatching anything.
 *
 * Inside a `<form>`, Next reads "Submit" on the last step and submits the
 * form, after checking every field in it and going back to the panel of the
 * first invalid one. Enter in a field moves to the next step rather than
 * submitting. So that a step's Next isn't stopped by a field in a later
 * panel, the Wizard checks the fields itself and sets `noValidate` on its
 * form while it's in it, putting it back once it leaves. Without a form,
 * there's nothing to submit, so the last step has no Next and the last
 * panel's own buttons finish the task.
 *
 * Style it through its parts and `:state(first)` and `:state(last)`.
 *
 * @attr {string} [back-label] - The Back button's text and so its accessible name, which it stays when an icon is slotted into `back-icon`. "Back" in English when unset.
 * @attr {string} [next-label] - The Next button's text and so its accessible name, which it stays when an icon is slotted into `next-icon`. "Next" in English when unset.
 * @attr {number} [step=1] - The current panel, from 1.
 * @attr {string} [submit-label] - The Next button's text on the last step, where it submits the form, and so its accessible name, which it stays when an icon is slotted into `submit-icon`. "Submit" in English when unset, as a native submit button's is.
 *
 * @slot {WizardPanel} - The Wizard Panels, in order
 * @slot {Element} [back-icon] - An icon to show in the Back button in place of its text, such as an SVG. The button is still named by its back-label.
 * @slot {Element} [next-icon] - An icon to show in the Next button in place of its text, such as an SVG. The button is still named by its next-label.
 * @slot {Steps} [steps] - A Steps that shows where the user is, which the Wizard keeps on its own step
 * @slot {Element} [submit-icon] - An icon to show in the Next button on the last step, in place of its text, such as a check mark. The button is still named by its submit-label.
 *
 * @csspart actions - The Back and Next buttons
 * @csspart back - The button to the previous step
 * @csspart next - The button to the next step, which submits the form on the last one. Without a form, the last step has none.
 * @csspart panels - Holds the panels
 *
 * @cssstate first - While its first panel shows.
 * @cssstate last - While its last panel shows.
 *
 * @fires {Event} change - When the user moves to another panel with Back, Next, Enter or a Step's button. Setting `step`, `next()` and `previous()` don't dispatch it.
 *
 * @readonly
 * @prop {WizardPanel[]} panels - Its Wizard Panels, in order.
 *
 * @method checkValidity - Whether every field in the current panel is valid. Dispatches "invalid" at each one that isn't, as a form's `checkValidity()` does, but shows nothing.
 * @returns boolean
 *
 * @method next - Goes to the next panel, stopping at the last. It doesn't check the current panel's fields or dispatch "change", which are only for the user's moves. Call `reportValidity()` first to check them.
 * @method previous - Goes to the previous panel, stopping at the first. It doesn't dispatch "change", which is only for the user's moves.
 *
 * @method reportValidity - Whether every field in the current panel is valid. Shows each invalid one's validity message and focuses the first, as a form's `reportValidity()` does.
 * @returns boolean
 */
export default class Wizard extends LitElement {
  /**
   * The Back button's text and so its accessible name, which it stays when an
   * icon is slotted into `back-icon`. "Back" in English when unset.
   */
  @property({ attribute: 'back-label', reflect: true })
  backLabel?: string;

  /**
   * The Next button's text and so its accessible name, which it stays when an
   * icon is slotted into `next-icon`. "Next" in English when unset.
   */
  @property({ attribute: 'next-label', reflect: true })
  nextLabel?: string;

  /**
   * The current panel, from 1.
   */
  @property({ reflect: true, type: Number, useDefault: true })
  step = 1;

  /**
   * The Next button's text on the last step, where it submits the form, and
   * so its accessible name, which it stays when an icon is slotted into
   * `submit-icon`. "Submit" in English when unset, as a native submit
   * button's is.
   */
  @property({ attribute: 'submit-label', reflect: true })
  submitLabel?: string;

  /** @internal Which version of Slab this is, for debugging. Not public API. */
  @property({ reflect: true })
  readonly version: string = slab.version;

  // Children rather than what's slotted, so they're known before the first
  // render, and `step` isn't clamped to a Wizard with no panels.
  get panels(): WizardPanel[] {
    return [...this.children].filter((child): child is WizardPanel => {
      return child instanceof WizardPanel;
    });
  }

  /**
   * Whether every field in the current panel is valid. Dispatches "invalid"
   * at each one that isn't, as a form's `checkValidity()` does, but shows
   * nothing.
   */
  checkValidity(): boolean {
    // Every one, rather than stopping at the first invalid one, so each
    // dispatches "invalid".
    return this.#controls(this.#panel)
      .map((control) => control.checkValidity())
      .every(Boolean);
  }

  override connectedCallback() {
    super.connectedCallback();

    this.#form = this.closest('form');

    if (this.#form) {
      this.#isFormNoValidate = this.#form.noValidate;

      // Capture, so it runs before the page's own "submit" listeners, which
      // shouldn't hear a submission that's really a move to the next step.
      this.#form.addEventListener('submit', this.#onFormSubmit, {
        capture: true,
      });
    }

    // Moved in the page, maybe to another form, which needs setting up as the
    // last one was.
    if (this.hasUpdated) {
      this.requestUpdate();
    }
  }

  override disconnectedCallback() {
    super.disconnectedCallback();

    if (this.#form) {
      this.#form.noValidate = this.#isFormNoValidate;

      this.#form.removeEventListener('submit', this.#onFormSubmit, {
        capture: true,
      });

      this.#form = null;
    }
  }

  /**
   * Goes to the next panel, stopping at the last. It doesn't check the
   * current panel's fields or dispatch "change", which are only for the
   * user's moves. Call `reportValidity()` first to check them.
   */
  next(): void {
    this.step = Math.min(this.step + 1, this.panels.length);
  }

  /**
   * Goes to the previous panel, stopping at the first. It doesn't dispatch
   * "change", which is only for the user's moves.
   */
  previous(): void {
    this.step = Math.max(this.step - 1, 1);
  }

  override render() {
    const isFirst = this.step <= 1;
    const isLast = this.#isLast;

    // The labels are the buttons' accessible names, so they stay names even
    // when icons are slotted in place of the text.
    const backLabel = this.backLabel ?? this.#strings.value.wizardBack;
    const nextLabel = this.nextLabel ?? this.#strings.value.wizardNext;
    const submitLabel = this.submitLabel ?? this.#strings.value.wizardSubmit;

    return html`<slot name="steps">
        <!--
          A Steps that shows where the user is, which the Wizard keeps on its own step
          @type {Steps}
        -->
      </slot>

      <div part="panels">
        <!-- Holds the panels -->
        <slot @slotchange=${this.#onSlotChange}>
          <!--
            The Wizard Panels, in order
            @type {WizardPanel}
          -->
        </slot>
      </div>

      <div part="actions">
        <!-- The Back and Next buttons -->
        <button
          aria-disabled=${isFirst ? 'true' : 'false'}
          aria-label=${backLabel}
          part="back"
          type="button"
          @click=${this.#onBackClick}
        >
          <!-- The button to the previous step -->
          <slot name="back-icon">
            <!--
              An icon to show in the Back button in place of its text, such as an SVG. The button is still named by its back-label.
              @type {Element}
            -->
            ${backLabel}
          </slot>
        </button>

        ${
          isLast && !this.#form
            ? ''
            : html`<button
                aria-label=${isLast ? submitLabel : nextLabel}
                part="next"
                type="button"
                @click=${this.#onNextClick}
              >
                <!-- The button to the next step, which submits the form on the last one. Without a form, the last step has none. -->
                ${
                  isLast
                    ? html`<slot name="submit-icon">
                        <!--
                          An icon to show in the Next button on the last step, in place of its text, such as a check mark. The button is still named by its submit-label.
                          @type {Element}
                        -->
                        ${submitLabel}
                      </slot>`
                    : html`<slot name="next-icon">
                        <!--
                          An icon to show in the Next button in place of its text, such as an SVG. The button is still named by its next-label.
                          @type {Element}
                        -->
                        ${nextLabel}
                      </slot>`
                }
              </button>`
        }
      </div>`;
  }

  /**
   * Whether every field in the current panel is valid. Shows each invalid
   * one's validity message and focuses the first, as a form's
   * `reportValidity()` does.
   */
  reportValidity(): boolean {
    return this.#reportValidity(this.#controls(this.#panel));
  }

  override updated() {
    this.#sync();
    this.#setState('first', this.step <= 1);
    this.#setState('last', this.#isLast);
  }

  // Kept to a panel that exists, however `step` was set.
  override willUpdate() {
    const count = this.panels.length;

    if (count > 0) {
      this.step = Math.min(Math.max(Math.trunc(this.step) || 1, 1), count);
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

    // Capture, so a Steps' "change" is handled, and stopped, before anything
    // hears it. The Wizard dispatches its own once it has checked the panels
    // along the way.
    this.addEventListener('change', this.#onChange, { capture: true });
    this.addEventListener('private-connected', this.#onConnected);
  }

  #form: HTMLFormElement | null = null;

  #internals: ElementInternals;

  // Whether its form was `noValidate` before the Wizard set it, which is
  // whether a submission checks the form's fields.
  #isFormNoValidate = false;

  #strings = new StringsController(this, wizardStrings);

  get #isLast() {
    return this.step >= this.panels.length;
  }

  get #panel(): WizardPanel | undefined {
    return this.panels[this.step - 1];
  }

  // By its slot rather than by its class, so a Steps whose definition loads
  // after the Wizard's is still put on its step: a property set before an
  // element upgrades is kept when it does.
  get #steps(): Steps | undefined {
    return [...this.children].find((child): child is Steps => {
      return child.slot === 'steps';
    });
  }

  #onBackClick = () => {
    if (this.step > 1) {
      this.#go(this.step - 1);
    }
  };

  #onChange = (event: Event) => {
    const steps = this.#steps;

    if (!steps || event.target !== steps) {
      return;
    }

    event.stopPropagation();

    // Back where it was until the panels along the way are checked, which
    // puts it where the Wizard ends up.
    const step = steps.step;
    steps.step = this.step;
    this.#go(step);
  };

  // A panel whose definition loads after the Wizard's upgrades in place, and
  // an upgrade isn't a change to the Wizard's child list.
  #onConnected = (event: Event) => {
    if (
      event.target instanceof WizardPanel &&
      event.target.parentElement === this
    ) {
      this.requestUpdate();
    }
  };

  #onFormSubmit = (event: SubmitEvent) => {
    // Enter in a field, which submits a form with no submit button, moves to
    // the next step until the last.
    if (!this.#isLast && !event.submitter) {
      event.preventDefault();
      event.stopImmediatePropagation();
      this.#go(this.step + 1);

      return;
    }

    if (
      this.#isFormNoValidate ||
      event.submitter?.hasAttribute('formnovalidate')
    ) {
      return;
    }

    const form = event.currentTarget as HTMLFormElement;
    const controls = [...form.elements].filter((element) => isControl(element));

    if (!this.#reportValidity(controls)) {
      event.preventDefault();
      event.stopImmediatePropagation();
    }
  };

  #onNextClick = () => {
    if (this.#isLast) {
      // Checked in its "submit" listener, as a native submission is checked
      // before "submit".
      this.#form?.requestSubmit();
    } else {
      this.#go(this.step + 1);
    }
  };

  #onSlotChange = () => {
    this.requestUpdate();
  };

  #controls(panel?: WizardPanel): Control[] {
    return panel ? [...panel.querySelectorAll('*')].filter(isControl) : [];
  }

  // The user's move: Back, Next, Enter or a Step's button. Going forward,
  // every panel it leaves behind is checked first, and the Wizard stops at the
  // first with an invalid field.
  #go(step: number) {
    const from = this.step;
    const to = Math.min(Math.max(step, 1), this.panels.length);

    const isValid = this.panels
      .slice(from - 1, to - 1)
      .every((panel) => this.#reportValidity(this.#controls(panel)));

    if (isValid) {
      this.step = to;
      this.#sync();
      this.#panel?.focus();
    }

    if (this.step !== from) {
      this.dispatchEvent(
        new Event('change', { bubbles: true, composed: true }),
      );
    }
  }

  // As a form's `reportValidity()`: each invalid control is told, so Slab's
  // show their messages, and the first is focused. A native control shows a
  // bubble when it's reported, and only one can show, so the others are only
  // checked. The first's panel is shown first, so it can take focus.
  #reportValidity(controls: Control[]): boolean {
    const invalid = controls.filter((control) => {
      return control.willValidate && !control.validity.valid;
    });

    const [first] = invalid;

    if (!first) {
      return true;
    }

    const index = this.panels.findIndex((panel) => panel.contains(first));

    if (index !== -1) {
      this.step = index + 1;
      this.#sync();
    }

    for (const control of invalid) {
      if (control === first || 'resetValidityFeedback' in control) {
        control.reportValidity();
      } else {
        control.checkValidity();
      }
    }

    first.focus();

    return false;
  }

  #setState(state: string, isActive: boolean) {
    if (isActive) {
      this.#internals.states.add(state);
    } else {
      this.#internals.states.delete(state);
    }
  }

  // Shows the current panel and puts the Steps on it. Run after every update,
  // and as soon as the user moves, so the new panel can take focus at once.
  #sync() {
    for (const [index, panel] of this.panels.entries()) {
      panel.hidden = index !== this.step - 1;
    }

    const steps = this.#steps;

    if (steps) {
      steps.step = this.step;
    }

    // Again on every update, in case something such as a Form put it back.
    if (this.#form) {
      this.#form.noValidate = true;
    }
  }
}
