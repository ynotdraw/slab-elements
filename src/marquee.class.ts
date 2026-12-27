import {
  html,
  isServer,
  type CSSResultGroup,
  type CSSResultOrNative,
  type PropertyValues,
} from 'lit';
import { property, state } from 'lit/decorators.js';
import { ifDefined } from 'lit/directives/if-defined.js';
import { createRef, ref } from 'lit/directives/ref.js';
import createElement from './library/create-element.js';
import LitElement from './library/lit-element.js';
import { MutationObserver, ResizeObserver } from './library/browser-classes.js';
import slab from './library/version.js';
import StringsController, { marqueeStrings } from './library/strings.js';
import styles from './marquee.styles.js';

// What a copy takes out of the tab sequence, so a keyboard user tabs through
// what's slotted once rather than once for each copy.
const focusable = [
  'a[href]',
  'area[href]',
  'button',
  'iframe',
  'input',
  'select',
  'summary',
  'textarea',
  '[contenteditable]',
  '[tabindex]',
].join(',');

// The element a Marquee's copies are in. Hidden from screenreaders, which read
// what's slotted once, and laid out as if its children were the track's own.
function createCopiesElement() {
  const element = createElement('div');

  // A server has none to set up.
  /* v8 ignore next 3 */
  if (isServer) {
    return element;
  }

  element.setAttribute('aria-hidden', 'true');
  element.style.display = 'contents';

  return element;
}

/**
 * A marquee with no visual styles: what's slotted moves across it in a
 * loop, such as a row of logos or a ticker of headlines.
 *
 * It moves toward the inline start, so leftward in a left-to-right page and
 * rightward in a right-to-left one, or upward with `orientation` set to
 * "vertical". `reverse` moves it the other way. `speed` is how fast, in
 * pixels a second.
 *
 * What's slotted is copied, as many times as it takes to fill the marquee,
 * so the loop has no gap. The copies are put in its light DOM, so the page's
 * styles apply to them as they do to what's slotted, in an element of their
 * own that's slotted after it. They're hidden from screenreaders, which read
 * what's slotted once, and anything focusable in them is taken out of the tab
 * sequence. They can still be clicked. Changing what's slotted copies it
 * again. Give the space between items to the `track` part, as a `gap`, so the
 * last item and the first of the next copy are as far apart as the rest.
 *
 * It's built on the `marquee` role, which a screenreader doesn't read
 * changes in. `label` names it.
 *
 * It pauses while the pointer is over it, and while something in it is
 * focused, as moving content should. A keyboard user who tabs into it gets
 * it back where it started, so what they focus is in view. It starts again
 * when the pointer or focus leaves.
 *
 * A button before it stops and starts it, as the Web Content Accessibility
 * Guidelines ask of anything that moves for more than five seconds, and so do
 * `stop()` and `start()`, as they do a native `<marquee>`. It starts out
 * stopped when the user prefers reduced motion, and the button starts it.
 *
 * Give it an `inline-size`, or a `block-size` when it's vertical, and style
 * it through its parts and states.
 *
 * @attr {string} [label] - Names the marquee.
 * @attr {'horizontal'|'vertical'} [orientation='horizontal'] - Which way it moves: along the inline axis, or the block axis when "vertical". Give it a `block-size` when it's vertical.
 * @attr {boolean} [reverse=false] - Moves it toward the inline end, or downward when it's vertical, rather than toward the start.
 * @attr {number} [speed=50] - How fast it moves, in pixels a second.
 * @attr {string} [start-label] - The button's text while it's stopped, and its name when an icon is slotted into `start-icon`. "Start scrolling" in English when unset.
 * @attr {string} [stop-label] - The button's text while it moves, and its name when an icon is slotted into `stop-icon`. "Stop scrolling" in English when unset.
 *
 * @slot {Node} - What moves across it
 * @slot {Element} [start-icon] - An icon to show in the button while it's stopped, in place of its text, such as an SVG. The button is still named by its start-label.
 * @slot {Element} [stop-icon] - An icon to show in the button while it moves, in place of its text, such as an SVG. The button is still named by its stop-label.
 *
 * @csspart button - The button that stops and starts it
 * @csspart track - What moves: what's slotted, then its copies. Give it a gap for the space between items.
 * @csspart viewport - The marquee, which clips the track
 *
 * @cssstate running - While it moves: not stopped, and not paused by the pointer or focus.
 * @cssstate stopped - While it's stopped, by its button or `stop()`, or because the user prefers reduced motion.
 *
 * @method start - Starts it moving again after `stop()`, as a native `<marquee>`'s `start()` does.
 * @method stop - Stops it where it is, as a native `<marquee>`'s `stop()` does, until `start()` or its button starts it.
 */
export default class Marquee extends LitElement {
  /**
   * Names the marquee.
   */
  @property({ reflect: true })
  label?: string;

  /**
   * Which way it moves: along the inline axis, or the block axis when
   * "vertical". Give it a `block-size` when it's vertical.
   */
  @property({ reflect: true, useDefault: true })
  orientation: 'horizontal' | 'vertical' = 'horizontal';

  /**
   * Moves it toward the inline end, or downward when it's vertical, rather
   * than toward the start.
   */
  @property({ reflect: true, type: Boolean })
  reverse = false;

  /**
   * How fast it moves, in pixels a second.
   */
  @property({ reflect: true, type: Number, useDefault: true })
  speed = 50;

  /**
   * The button's text while it's stopped, and its name when an icon is
   * slotted into `start-icon`. "Start scrolling" in English when unset.
   */
  @property({ attribute: 'start-label', reflect: true })
  startLabel?: string;

  /**
   * The button's text while it moves, and its name when an icon is slotted
   * into `stop-icon`. "Stop scrolling" in English when unset.
   */
  @property({ attribute: 'stop-label', reflect: true })
  stopLabel?: string;

  /** @internal Which version of Slab this is, for debugging. Not public API. */
  @property({ reflect: true })
  readonly version: string = slab.version;

  override connectedCallback() {
    super.connectedCallback();

    // Once, as a native `<video>` checks `autoplay` once, so a marquee that's
    // moved around the page doesn't stop again after the user started it.
    if (!this.#isConnectedBefore) {
      this.#isConnectedBefore = true;

      this.isStopped = matchMedia('(prefers-reduced-motion: reduce)').matches;
    }

    // Observed again when it's moved, after `disconnectedCallback()` stopped
    // observing. The first time, `firstUpdated()` does it, once there's a
    // viewport.
    if (this.hasUpdated) {
      this.#observe();
    }
  }

  override disconnectedCallback() {
    super.disconnectedCallback();
    this.#mutationObserver.disconnect();
    this.#resizeObserver.disconnect();
  }

  override firstUpdated() {
    this.#observe();
  }

  override render() {
    // On the button as well as in it, so it's still the button's name when an
    // icon is slotted in place of the text.
    const startLabel = this.startLabel ?? this.#strings.value.marqueeStart;
    const stopLabel = this.stopLabel ?? this.#strings.value.marqueeStop;

    return html`<button
        aria-label=${this.isStopped ? startLabel : stopLabel}
        part="button"
        type="button"
        @click=${this.#onButtonClick}
      >
        <!-- The button that stops and starts it -->
        ${
          this.isStopped
            ? html`<slot name="start-icon">
                <!--
                  An icon to show in the button while it's stopped, in place of its text, such as an SVG. The button is still named by its start-label.
                  @type {Element}
                -->
                ${startLabel}
              </slot>`
            : html`<slot name="stop-icon">
                <!--
                  An icon to show in the button while it moves, in place of its text, such as an SVG. The button is still named by its stop-label.
                  @type {Element}
                -->
                ${stopLabel}
              </slot>`
        }
      </button>

      <div
        aria-label=${ifDefined(this.label)}
        part="viewport"
        role="marquee"
        ${ref(this.#viewportElementRef)}
        @focusin=${this.#onFocusIn}
        @focusout=${this.#onFocusOut}
        @pointerenter=${this.#onPointerEnter}
        @pointerleave=${this.#onPointerLeave}
      >
        <!-- The marquee, which clips the track -->
        <div part="track" ${ref(this.#trackElementRef)}>
          <!-- What moves: what's slotted, then its copies. Give it a gap for the space between items. -->
          <slot @slotchange=${this.#onSlotChange}>
            <!--
              What moves across it
              @type {Node}
            -->
          </slot>
        </div>
      </div>`;
  }

  /**
   * Starts it moving again after `stop()`, as a native `<marquee>`'s
   * `start()` does.
   */
  start(): void {
    this.isStopped = false;
  }

  /**
   * Stops it where it is, as a native `<marquee>`'s `stop()` does, until
   * `start()` or its button starts it.
   */
  stop(): void {
    this.isStopped = true;
  }

  override updated(changes: PropertyValues<this>) {
    if (
      changes.has('orientation') ||
      changes.has('reverse') ||
      changes.has('speed')
    ) {
      this.#layOut();
    }

    this.#play();
  }

  // Functional styles go in here rather than in `styles`, so a subclass that
  // sets its own `styles` keeps them.
  protected static override finalizeStyles(
    subclassStyles: CSSResultGroup = [],
  ): CSSResultOrNative[] {
    return super.finalizeStyles([styles, subclassStyles]);
  }

  // Whether something in it has focus from the keyboard, which puts it back
  // where it started, so what's focused is in view.
  @state()
  private isKeyboardFocused = false;

  // Whether the pointer is over it, or something in it has focus from a
  // click, which pause it until they leave.
  @state()
  private isPaused = false;

  // Whether its button or `stop()` stopped it, until its button or `start()`
  // starts it.
  @state()
  private isStopped = false;

  #animation?: Animation;

  // The element its copies are in, slotted after what's slotted. Made once,
  // and put back whenever it's taken out.
  #copiesElement = createCopiesElement();

  #internals = this.attachInternals();

  #isConnectedBefore = false;

  // What's slotted changing, anywhere in it, so it's copied again. Its own
  // copies changing isn't, since `#copy()` drops the records it makes.
  #mutationObserver = new MutationObserver((records) => {
    if (
      records.some(
        (record) =>
          !this.#copiesElement.contains(record.target) &&
          !(record.target === this && record.type === 'attributes'),
      )
    ) {
      this.#copy();
    }
  });

  // The viewport and the track, so a marquee that's resized, or whose
  // content loads or changes size, has as many copies as it needs and moves
  // as far as one copy is long.
  #resizeObserver = new ResizeObserver(() => {
    this.#layOut();
  });

  #strings = new StringsController(this, marqueeStrings);

  #trackElementRef = createRef<HTMLDivElement>();

  #viewportElementRef = createRef<HTMLDivElement>();

  get #isVertical() {
    return this.orientation === 'vertical';
  }

  // What's slotted into the default slot: its children, but for the icons
  // and its copies, and whitespace that lays out as nothing.
  get #originals(): Node[] {
    return [...this.childNodes].filter((node) =>
      node instanceof Element
        ? !node.slot && node !== this.#copiesElement
        : node instanceof Text && node.data.trim() !== '',
    );
  }

  #onButtonClick = () => {
    this.isStopped = !this.isStopped;
  };

  // From the keyboard, it goes back to where it started, so what's focused is
  // what's slotted, in view, rather than wherever the loop had moved it.
  // From a click, it pauses where it is, so what was clicked stays put.
  #onFocusIn = (event: FocusEvent) => {
    const target = event.composedPath()[0];

    if (target instanceof Element && target.matches(':focus-visible')) {
      this.isKeyboardFocused = true;
      this.#animation?.cancel();

      target.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    } else {
      this.isPaused = true;
    }
  };

  // Not when focus moves to something else in it.
  #onFocusOut = (event: FocusEvent) => {
    if (
      event.relatedTarget instanceof Node &&
      this.contains(event.relatedTarget)
    ) {
      return;
    }

    this.#viewportElementRef.value?.scrollTo(0, 0);
    this.isKeyboardFocused = false;
    this.isPaused = this.#viewportElementRef.value?.matches(':hover') ?? false;
  };

  #onPointerEnter = () => {
    this.isPaused = true;
  };

  // Still paused while what was clicked in it has focus.
  #onPointerLeave = () => {
    this.isPaused = this.querySelector(':focus-within') !== null;
  };

  #onSlotChange = () => {
    this.#copy();
  };

  // Copies what's slotted into `#copiesElement`, `count` times, or as many
  // times as it already has.
  #copy(count = this.#copiesElement.childElementCount) {
    const originals = this.#originals;

    const copies = Array.from(
      { length: originals.length > 0 ? count : 0 },
      () => {
        // Laid out as if its children were the track's own, so a `gap` on the
        // track spaces them as it does what's slotted.
        const copy = document.createElement('div');
        copy.style.display = 'contents';

        for (const original of originals) {
          const clone = original.cloneNode(true);

          // An ID is unique, and a copy's would be a second. A copy of a form
          // control isn't submitted without a name, uncheck the radio it's a
          // copy of, or keep the form from submitting.
          if (clone instanceof Element) {
            for (const element of [clone, ...clone.querySelectorAll('*')]) {
              element.removeAttribute('id');
              element.removeAttribute('name');
              element.removeAttribute('required');

              if (element.matches(focusable)) {
                element.setAttribute('tabindex', '-1');
              }
            }
          }

          copy.append(clone);
        }

        return copy;
      },
    );

    this.#copiesElement.replaceChildren(...copies);

    // Last, so its copies come after what's slotted, even once something's
    // added after it.
    if (this.lastChild !== this.#copiesElement) {
      this.append(this.#copiesElement);
    }

    // Its own changes aren't what's slotted changing.
    this.#mutationObserver.takeRecords();
    this.#layOut();
  }

  // Measures how far apart what's slotted and its first copy are, makes as
  // many copies as fill the viewport, and moves the track that far, over
  // and over, so each copy takes the place of the one before it.
  #layOut() {
    const viewport = this.#viewportElementRef.value;
    const track = this.#trackElementRef.value;

    // Only ever after the first render, so they're there.
    /* v8 ignore next 3 */
    if (!viewport || !track) {
      return;
    }

    // `#copy()` has made no copies of nothing.
    if (this.#originals.length === 0) {
      this.#animation?.cancel();
      this.#animation = undefined;
      this.#setStates();

      return;
    }

    // One copy to measure against, at least.
    if (this.#copiesElement.childElementCount === 0) {
      this.#copy(1);

      return;
    }

    // The track is what's slotted and its copies, end to end and spaced
    // alike, so one copy's length, with the gap after it, is the track's
    // length, and one more gap, shared between them. From its layout rather
    // than where it's drawn, which is moved, and in Safari off by a fraction
    // of a pixel once it is.
    const style = getComputedStyle(track);

    // To the 64th of a pixel that layout works in, so a duration isn't off by
    // a rounding error.
    const length =
      Math.round(
        ((Number.parseFloat(this.#isVertical ? style.height : style.width) +
          (Number.parseFloat(
            this.#isVertical ? style.rowGap : style.columnGap,
          ) || 0)) /
          (this.#copiesElement.childElementCount + 1)) *
          64,
      ) / 64;

    // Not when what's slotted takes no room, or isn't laid out at all.
    if (!(length > 0)) {
      this.#animation?.cancel();
      this.#animation = undefined;
      this.#setStates();

      return;
    }

    // Toward the inline start, which is to the right in a right-to-left
    // marquee.
    const distance =
      !this.#isVertical && style.direction === 'rtl' ? -length : length;

    const viewportLength = this.#isVertical
      ? viewport.clientHeight
      : viewport.clientWidth;

    // Enough that the track, moved one copy along, still fills the viewport,
    // but not so many that something tiny is copied without end.
    const count = Math.min(
      Math.max(Math.ceil(viewportLength / length), 1),
      100,
    );

    if (count !== this.#copiesElement.childElementCount) {
      this.#copy(count);

      return;
    }

    const translate = (by: number) =>
      this.#isVertical ? `0 ${String(by)}px` : `${String(by)}px 0`;

    const keyframes = [
      { translate: '0 0' },
      { translate: translate(-distance) },
    ];

    // One that isn't a number, or isn't more than 0, is the default.
    const speed =
      Number.isFinite(this.speed) && this.speed > 0 ? this.speed : 50;

    const duration = (length / speed) * 1000;
    const direction = this.reverse ? 'reverse' : 'normal';

    if (this.#animation) {
      const effect = this.#animation.effect as KeyframeEffect;
      const before = Number(effect.getTiming().duration);

      // How far along the loop it was, so it carries on from there. Nowhere
      // when it was canceled.
      const fraction = (Number(this.#animation.currentTime) % before) / before;

      effect.setKeyframes(keyframes);
      effect.updateTiming({ direction, duration });
      this.#animation.currentTime = fraction * duration;
    } else {
      this.#animation = track.animate(keyframes, {
        direction,
        duration,
        easing: 'linear',
        iterations: Infinity,
      });
    }

    this.#play();
  }

  #observe() {
    // Only ever after the first render, so they're there.
    this.#resizeObserver.observe(this.#viewportElementRef.value as Element);
    this.#resizeObserver.observe(this.#trackElementRef.value as Element);

    this.#mutationObserver.observe(this, {
      attributes: true,
      characterData: true,
      childList: true,
      subtree: true,
    });

    this.#copy();
  }

  // Moves it, or keeps it where it is, as its state says.
  #play() {
    const animation = this.#animation;

    if (animation) {
      if (this.isKeyboardFocused) {
        animation.cancel();
      } else if (this.isStopped || this.isPaused) {
        animation.pause();
      } else {
        animation.play();
      }
    }

    this.#setStates();
  }

  #setStates() {
    const isRunning =
      this.#animation !== undefined &&
      !this.isStopped &&
      !this.isPaused &&
      !this.isKeyboardFocused;

    if (isRunning) {
      this.#internals.states.add('running');
    } else {
      this.#internals.states.delete('running');
    }

    if (this.isStopped) {
      this.#internals.states.add('stopped');
    } else {
      this.#internals.states.delete('stopped');
    }
  }
}
