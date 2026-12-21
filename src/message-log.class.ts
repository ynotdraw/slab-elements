import {
  html,
  LitElement,
  nothing,
  type CSSResultGroup,
  type CSSResultOrNative,
  type PropertyValues,
} from 'lit';
import { property, state } from 'lit/decorators.js';
import { ifDefined } from 'lit/directives/if-defined.js';
import { createRef, ref } from 'lit/directives/ref.js';
import announce from './library/announce.js';
import isWebKit from './library/is-webkit.js';
import required from './library/required.js';
import slab from './library/version.js';
import StringsController, { messageLogStrings } from './library/strings.js';
import styles from './message-log.styles.js';

// How far from the end, in pixels, still counts as at the end. A little,
// because a zoomed page can leave a scroll position a fraction of a pixel
// short of it.
const endTolerance = 2;

/**
 * A message log with no visual styles: a list of messages that stays
 * scrolled to the newest one and announces each new one, such as a chat or
 * a conversation with an assistant.
 *
 * It's built on the `log` role, a polite live region whose additions a
 * screenreader reads as they arrive. Each slotted element is a message, in
 * order, oldest first. Add a message to the end and it's announced. `label`
 * names it.
 *
 * It scrolls, so give it a `block-size` or a `max-block-size`. It starts at
 * the end, and stays there as messages are added or grow, such as a reply
 * that streams in a word at a time, as long as the user is there. Once they
 * scroll back to read, it stays where they left it, and a button appears that
 * takes them back to the newest message, as does `scrollToEnd()`. It matches
 * `:state(at-end)` while it's at the end.
 *
 * Set `busy` while a message is still arriving, such as a streamed reply, so
 * a screenreader waits and reads it once it's whole rather than a word at a
 * time.
 *
 * Safari's VoiceOver doesn't announce content slotted into a live region, so
 * in Safari, and every browser on iOS, new messages are also announced
 * through an announcement of their own, once `busy` is unset.
 *
 * @attr {string} label - Names the log.
 * @attr {boolean} [busy=false] - A message is still arriving. A screenreader waits until it's unset to read it.
 * @attr {string} [latest-label] - The text of the button that scrolls to the newest message, and its name when an icon is slotted into `latest-icon`. "Jump to latest" in English when unset.
 *
 * @slot {Element} - The messages, oldest first
 * @slot {Element} [latest-icon] - An icon to show in the button that scrolls to the newest message, in place of its text, such as an SVG. The button is still named by its latest-label.
 *
 * @csspart button - The button that scrolls to the newest message. It's there only while the log isn't at the end.
 * @csspart log - The log, which scrolls
 * @csspart messages - The messages, inside the log
 *
 * @cssstate at-end - While it's scrolled to the newest message, and stays there as messages are added.
 *
 * @method scrollToEnd - Scrolls to the newest message, where it stays as messages are added, until the user scrolls back.
 */
export default class MessageLog extends LitElement {
  /**
   * A message is still arriving. A screenreader waits until it's unset to
   * read it.
   */
  @property({ reflect: true, type: Boolean })
  busy = false;

  /**
   * Names the log.
   */
  @property({ reflect: true })
  @required
  label?: string;

  /**
   * The text of the button that scrolls to the newest message, and its name
   * when an icon is slotted into `latest-icon`. "Jump to latest" in English
   * when unset.
   */
  @property({ attribute: 'latest-label', reflect: true })
  latestLabel?: string;

  /** @internal Which version of Slab this is, for debugging. Not public API. */
  @property({ reflect: true })
  readonly version: string = slab.version;

  override connectedCallback() {
    super.connectedCallback();

    // Observed again when it's moved, after `disconnectedCallback()` stopped
    // observing. The first time, `firstUpdated()` does it, once there's a
    // log.
    if (this.hasUpdated) {
      // Moving it can put its log back at the top, and say so with a
      // "scroll" event. That's not the user scrolling back, so it stays at
      // the end if it was there, which observing it again puts it back to.
      this.#endScrollTop = 0;
      this.#observe();
    }
  }

  override disconnectedCallback() {
    super.disconnectedCallback();
    this.#resizeObserver.disconnect();
  }

  override firstUpdated() {
    this.#observe();
  }

  override render() {
    // On the button as well as in it, so it's still the button's name when an
    // icon is slotted in place of the text.
    const latestLabel =
      this.latestLabel ?? this.#strings.value.messageLogLatest;

    return html`<div
        aria-busy=${this.busy ? 'true' : 'false'}
        aria-label=${ifDefined(this.label)}
        part="log"
        role="log"
        tabindex="0"
        ${ref(this.#logElementRef)}
        @scroll=${this.#onScroll}
        @touchcancel=${this.#onTouchEnd}
        @touchend=${this.#onTouchEnd}
        @touchstart=${this.#touchStartListener}
      >
        <!-- The log, which scrolls -->
        <div part="messages" ${ref(this.#messagesElementRef)}>
          <!-- The messages, inside the log -->
          <slot @slotchange=${this.#onSlotChange}>
            <!--
              The messages, oldest first
              @type {Element}
            -->
          </slot>
        </div>
      </div>

      ${
        this.isAtEnd
          ? nothing
          : html`<button
              aria-label=${latestLabel}
              part="button"
              type="button"
              @click=${this.#onButtonClick}
            >
              <!-- The button that scrolls to the newest message. It's there only while the log isn't at the end. -->
              <slot name="latest-icon">
                <!--
                  An icon to show in the button that scrolls to the newest message, in place of its text, such as an SVG. The button is still named by its latest-label.
                  @type {Element}
                -->
                ${latestLabel}
              </slot>
            </button>`
      }`;
  }

  /**
   * Scrolls to the newest message, where it stays as messages are added,
   * until the user scrolls back.
   */
  scrollToEnd(): void {
    this.isAtEnd = true;

    // Before its first render, there's no log to scroll yet. It's observed
    // once there is, which scrolls it to the end, since it's at the end.
    if (this.hasUpdated) {
      this.#stickToEnd();
    }
  }

  override updated(changes: PropertyValues) {
    if (changes.has('isAtEnd')) {
      if (this.isAtEnd) {
        this.#internals.states.add('at-end');
      } else {
        this.#internals.states.delete('at-end');
      }
    }

    // Once it's whole, what arrived while it was busy is announced.
    if (changes.has('busy') && !this.busy) {
      this.#announceArrivals();
    }
  }

  // Functional styles go in here rather than in `styles`, so a subclass that
  // sets its own `styles` keeps them.
  protected static override finalizeStyles(
    subclassStyles?: CSSResultGroup,
  ): CSSResultOrNative[] {
    return super.finalizeStyles([styles, subclassStyles ?? []]);
  }

  // Whether it's scrolled to the end, where it stays as messages are added
  // or grow. It starts there.
  @state()
  private isAtEnd = true;

  // Messages added since the last were announced, to announce in WebKit.
  #arrivals = new Set<Element>();

  // Where it last scrolled itself to the end. A "scroll" event can arrive
  // after messages were added below that, when it's no longer at the end,
  // and that's not the user scrolling back.
  #endScrollTop = 0;

  #internals = this.attachInternals();

  // Whether its slot has had its first "slotchange", which is for the
  // messages it starts with.
  #isSlotted = false;

  // Whether a finger is on the log. It isn't scrolled out from under one,
  // which fights the user and makes the scroll they start hitch on iOS.
  #isTouched = false;

  #logElementRef = createRef<HTMLDivElement>();

  // The messages it's had, so only new ones are announced. Those it starts
  // with are already there when a screenreader finds it, and aren't.
  #messages = new WeakSet<Element>();

  #messagesElementRef = createRef<HTMLDivElement>();

  // The log, and the messages in it, so a log that's resized, or whose
  // messages are added, removed or grow, stays at the end if it was there.
  #resizeObserver = new ResizeObserver(() => {
    if (this.isAtEnd && !this.#isTouched) {
      this.#stickToEnd();
    }
  });

  #strings = new StringsController(this, messageLogStrings);

  // Passive, so iOS doesn't hold a scroll until the listener has run to see
  // whether it cancels the touch. It never does.
  #touchStartListener = {
    handleEvent: () => {
      this.#isTouched = true;
    },
    passive: true,
  };

  get #log() {
    return this.#logElementRef.value as HTMLElement;
  }

  #onButtonClick = () => {
    this.scrollToEnd();

    // The button goes once it's at the end, so focus goes to the log rather
    // than to the page.
    this.#log.focus({ preventScroll: true });
  };

  #onScroll = () => {
    const log = this.#log;

    // Its own scroll to the end, or further down, so still at the end. Only
    // scrolling back up, above where it scrolled itself, leaves the end.
    // Where it scrolled itself only ever moves down here, so a slow scroll
    // back, a pixel at a time, isn't taken for its own.
    if (this.isAtEnd && log.scrollTop >= this.#endScrollTop - endTolerance) {
      this.#endScrollTop = Math.max(this.#endScrollTop, log.scrollTop);
      return;
    }

    this.isAtEnd =
      log.scrollHeight - log.scrollTop - log.clientHeight <= endTolerance;

    // Scrolled back to the end by the user, or there because its messages
    // got shorter, which is where it's now at the end.
    if (this.isAtEnd) {
      this.#endScrollTop = log.scrollTop;
    }
  };

  // What was added while a finger was on it is scrolled to once it's lifted,
  #onSlotChange = () => {
    const isFirst = !this.#isSlotted;
    this.#isSlotted = true;

    for (const message of this.children) {
      if (!this.#messages.has(message)) {
        this.#messages.add(message);

        if (!isFirst) {
          this.#arrivals.add(message);
        }
      }
    }

    if (!this.busy) {
      this.#announceArrivals();
    }
  };

  // if the user didn't scroll back meanwhile.
  #onTouchEnd = () => {
    this.#isTouched = false;

    if (this.isAtEnd) {
      this.#stickToEnd();
    }
  };

  // Safari's VoiceOver doesn't announce content slotted into the log, so in
  // WebKit it's announced from the document instead, as Toast does. From the
  // document because VoiceOver speaks that one whatever has focus.
  #announceArrivals() {
    const text = [...this.#arrivals]
      .filter((message) => message.parentElement === this)
      .map((message) => message.textContent.replaceAll(/\s+/g, ' ').trim())
      .join(' ');

    this.#arrivals.clear();

    if (isWebKit()) {
      announce(text, { notifier: document, source: this });
    }
  }

  #observe() {
    // Both are rendered by the first update, which comes before this.
    this.#resizeObserver.observe(this.#log);
    this.#resizeObserver.observe(this.#messagesElementRef.value as Element);
  }

  #stickToEnd() {
    const log = this.#log;

    // Instantly, even when a page's styles make it scroll smoothly, so it
    // isn't seen partway there, and taken to have been scrolled back.
    log.scrollTo({ behavior: 'instant', top: log.scrollHeight });
    this.#endScrollTop = log.scrollTop;
  }
}
