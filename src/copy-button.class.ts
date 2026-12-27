import {
  html,
  type CSSResultGroup,
  type CSSResultOrNative,
  type PropertyValues,
} from 'lit';
import { createRef, ref } from 'lit/directives/ref.js';
import { property } from 'lit/decorators.js';
import { when } from 'lit/directives/when.js';
import LitElement from './library/lit-element.js';
import slab from './library/version.js';
import AriaForwarding from './library/aria-forwarding.js';
import announce from './library/announce.js';
import isWebKit from './library/is-webkit.js';
import StringsController, { copyButtonStrings } from './library/strings.js';
import LabelSlotController from './library/label-slot.js';
import required from './library/required.js';
import styles from './copy-button.styles.js';

/**
 * A copy button with no visual styles, around a native `<button>`, that
 * writes text to the clipboard when it's pressed.
 *
 * What it copies is `value`, or, when `from` is set, what's in the element
 * with that `id` at the moment it's pressed: the `value` of an `<input>`,
 * `<textarea>` or anything else with a string `value`, and the text of
 * anything without one, as it's rendered. So a `<pre>` keeps its line breaks.
 * The element is looked up in the button's own tree, as a `<label>`'s `for` is.
 *
 * Once the text is copied, `copied-label` is announced and the host matches
 * `:state(copied)` for `feedback-duration`, which is when a design shows it.
 * The clipboard can refuse, in a page that isn't served securely or in a frame
 * without permission. Then `failed-label` is announced, the host matches
 * `:state(failed)`, and "copy-error" is dispatched instead of "copied".
 *
 * Safari's VoiceOver doesn't read the status region these are announced
 * from, so in Safari, and every browser on iOS, they're also announced through
 * an announcement of their own.
 *
 * The `label` slot takes elements in place of the label's text, such as an icon
 * that changes with `:state(copied)`, or a second line that says what's copied.
 * A button's name is flattened to text, so all of it is read as the name. When
 * it has no text, as an icon on its own doesn't, `label` is the name.
 *
 * @attr {string} label - Names it. It's the accessible name, and the visible label where there is one.
 * @attr {string} [copied-label] - Announced once the text is copied. "Copied" in English when unset.
 * @attr {boolean} [disabled=false] - Disables it, as `disabled` does a native control: the user can't focus or use it, and a form control's value isn't submitted.
 * @attr {string} [failed-label] - Announced when the clipboard refuses. "Couldn't copy" in English when unset.
 * @attr {number} [feedback-duration=2000] - Milliseconds the host matches `:state(copied)` or `:state(failed)` for.
 * @attr {string} [from] - The `id` of an element to copy from, instead of `value`.
 * @attr {string} [value=''] - The text to copy.
 *
 * @slot {Element | string} [label] - The label, in place of the text of label. Its text is the accessible name, or label is when it has none, as an icon doesn't.
 *
 * @csspart button - The button
 *
 * @cssstate copied - For `feedback-duration` after the text is copied.
 * @cssstate disabled - While it's disabled.
 * @cssstate failed - For `feedback-duration` after the clipboard refuses.
 *
 * @fires {Event} copied - When the text is copied.
 * @fires {Event} copy-error - When the text can't be copied, such as when the browser doesn't allow it.
 */
export default class CopyButton extends LitElement {
  static override shadowRootOptions: ShadowRootInit = {
    ...LitElement.shadowRootOptions,
    delegatesFocus: true,
  };

  /**
   * Announced once the text is copied. "Copied" in English when unset.
   */
  @property({ attribute: 'copied-label', reflect: true })
  copiedLabel?: string;

  @property({ reflect: true, type: Boolean })
  disabled = false;

  /**
   * Announced when the clipboard refuses. "Couldn't copy" in English when
   * unset.
   */
  @property({ attribute: 'failed-label', reflect: true })
  failedLabel?: string;

  /**
   * Milliseconds the host matches `:state(copied)` or `:state(failed)` for.
   */
  @property({
    attribute: 'feedback-duration',
    reflect: true,
    type: Number,
    useDefault: true,
  })
  feedbackDuration = 2000;

  /**
   * The `id` of an element to copy from, instead of `value`.
   */
  @property({ reflect: true })
  from?: string;

  @property({ reflect: true })
  @required
  label?: string;

  /**
   * The text to copy.
   */
  @property({ reflect: true, useDefault: true })
  value = '';

  /** @internal Which version of Slab this is, for debugging. Not public API. */
  @property({ reflect: true })
  readonly version: string = slab.version;

  override click() {
    this.#buttonElementRef.value?.click();
  }

  override disconnectedCallback() {
    super.disconnectedCallback();
    this.#setFeedback();
  }

  override focus(options?: FocusOptions) {
    this.#buttonElementRef.value?.focus(options);
  }

  override render() {
    // The status is beside the button rather than in it, so the button's
    // name stays its label while the feedback is announced. It's rendered
    // empty from the start, because a live region added along with its text
    // isn't announced.
    //
    // The label's text is in a `<span>` because a `<slot>` has no box of its
    // own, so a test that finds it by its text couldn't click it in every
    // browser.
    return html`<button
        part="button"
        type="button"
        ?disabled=${this.disabled}
        @click=${this.#onClick}
        ${ref(this.#buttonElementRef)}
      >
        <slot name="label" @slotchange=${this.#labelSlot.onSlotChange}>
          <!--
            The label, in place of the text of label. Its text is the accessible name, or label is when it has none, as an icon doesn't.
            @type {Element | string}
          -->
          <span>${this.label}</span>
        </slot>

        ${when(
          this.#labelSlot.isUnnamed,
          () => html`<span data-test="label-name">${this.label}</span>`,
        )}
      </button>

      <span data-test="status" role="status">${this.#status}</span>`;
  }

  override updated(changes: PropertyValues<this>) {
    if (changes.has('disabled')) {
      if (this.disabled) {
        this.#internals.states.add('disabled');
      } else {
        this.#internals.states.delete('disabled');
      }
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
    target: () => this.#buttonElementRef.value,
  });

  #buttonElementRef = createRef<HTMLButtonElement>();

  #feedback?: 'copied' | 'failed';

  #internals: ElementInternals;

  #labelSlot = new LabelSlotController(this);

  #strings = new StringsController(this, copyButtonStrings);

  #timeoutId?: ReturnType<typeof setTimeout>;

  get #status(): string {
    switch (this.#feedback) {
      case 'copied': {
        return this.copiedLabel ?? this.#strings.value.copyButtonCopied;
      }
      case 'failed': {
        return this.failedLabel ?? this.#strings.value.copyButtonFailed;
      }
      case undefined: {
        return '';
      }
    }
  }

  // Read when the button is pressed rather than when `from` is set, so it's
  // whatever the element holds by then.
  get #text(): string | undefined {
    if (this.from === undefined) {
      return this.value;
    }

    const root = this.getRootNode() as Document | ShadowRoot;

    // Rather than `querySelector()`, which would need the `id` escaped.
    // eslint-disable-next-line unicorn/prefer-query-selector
    const element = root.getElementById(this.from);

    if (!element) {
      return;
    }

    return 'value' in element && typeof element.value === 'string'
      ? element.value
      : // Rather than `textContent`, so it's the text as it's rendered: line
        // breaks for `<br>`s and blocks, and nothing that's hidden.
        // eslint-disable-next-line unicorn/prefer-dom-node-text-content
        element.innerText;
  }

  async #onClick() {
    // Started before anything is awaited, while the press is still being
    // handled. Safari only lets a page write to the clipboard then.
    const isCopied = this.#write(this.#text);

    // Cleared first, so a second press while the first's feedback is still
    // showing is announced again.
    this.#setFeedback();
    await this.updateComplete;

    if (await isCopied) {
      this.#setFeedback('copied');

      this.dispatchEvent(
        new Event('copied', { bubbles: true, composed: true }),
      );
    } else {
      this.#setFeedback('failed');

      this.dispatchEvent(
        new Event('copy-error', { bubbles: true, composed: true }),
      );
    }
  }

  #setFeedback(feedback?: 'copied' | 'failed') {
    clearTimeout(this.#timeoutId);

    this.#feedback = feedback;
    this.#internals.states.delete('copied');
    this.#internals.states.delete('failed');

    if (feedback) {
      this.#internals.states.add(feedback);

      // Safari's VoiceOver doesn't read the status region in the shadow root,
      // so in WebKit the feedback is announced from the document instead.
      if (isWebKit()) {
        announce(this.#status, { notifier: document, source: this });
      }

      this.#timeoutId = setTimeout(() => {
        this.#setFeedback();
      }, this.feedbackDuration);
    }

    this.requestUpdate();
  }

  async #write(text: string | undefined): Promise<boolean> {
    if (text === undefined) {
      return false;
    }

    try {
      // `navigator.clipboard` is undefined where the page isn't served
      // securely, which throws here and is caught like a refusal.
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      return false;
    }
  }
}
