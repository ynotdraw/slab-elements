import { html, type PropertyValues } from 'lit';
import { property } from 'lit/decorators.js';
import LitElement from './library/lit-element.js';
import { formatOptionsConverter, localeOf } from './library/format.js';
import slab from './library/version.js';

const hour = 60 * 60 * 1000;
const minute = 60 * 1000;
const second = 1000;

type UnitStyle = '2-digit' | 'long' | 'narrow' | 'numeric' | 'short';

/**
 * `Intl.DurationFormat`'s options. They're declared here rather than taken
 * from `Intl.DurationFormatOptions`, which is only in TypeScript's ES2025
 * library, so a project on an older one can still check Slab's types.
 */
export interface TimerFormatOptions {
  days?: UnitStyle;
  daysDisplay?: 'always' | 'auto';
  fractionalDigits?: 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9;
  hours?: UnitStyle;
  hoursDisplay?: 'always' | 'auto';
  localeMatcher?: 'best fit' | 'lookup';
  microseconds?: UnitStyle;
  microsecondsDisplay?: 'always' | 'auto';
  milliseconds?: UnitStyle;
  millisecondsDisplay?: 'always' | 'auto';
  minutes?: UnitStyle;
  minutesDisplay?: 'always' | 'auto';
  months?: UnitStyle;
  monthsDisplay?: 'always' | 'auto';
  nanoseconds?: UnitStyle;
  nanosecondsDisplay?: 'always' | 'auto';
  numberingSystem?: string;
  seconds?: UnitStyle;
  secondsDisplay?: 'always' | 'auto';
  style?: 'digital' | 'long' | 'narrow' | 'short';
  weeks?: UnitStyle;
  weeksDisplay?: 'always' | 'auto';
  years?: UnitStyle;
  yearsDisplay?: 'always' | 'auto';
}

/**
 * A stopwatch or countdown with no visual styles, in a native `<time>` with
 * the `timer` role. Its `datetime` is the time it shows as a duration, such
 * as "PT1M5S", so it stays machine-readable.
 *
 * It's controlled the way a native `<video>` is, there being no native timer:
 * `play()` starts it, `pause()` stops it, and `currentTime` is how many
 * seconds have passed, which you set to start again or skip ahead. `paused`
 * and `ended` say where it is, and it dispatches "play", "pause",
 * "timeupdate" and "ended" as a `<video>` does. `autoplay` starts it as soon
 * as it's on the page.
 *
 * With no `duration` it counts up for as long as it plays. With one, in
 * seconds, it stops there and dispatches "ended". `countdown` shows the time
 * that's left rather than the time that's passed.
 *
 * It keeps time from the clock rather than by counting ticks, so it stays
 * right when a background tab slows its timers, and it renders again only
 * when the time it shows changes: every second, or more often with
 * `fractionalDigits` in `format-options`.
 *
 * It's formatted with `Intl.DurationFormat`, in the language of the nearest
 * `lang`, or the browser's when there's none, as digits, such as "01:05", and
 * with hours once there are any. Set `format-options` to change that, such as
 * `{ "style": "long" }` for "1 minute, 5 seconds", or
 * `{ "fractionalDigits": 2 }` for hundredths.
 *
 * Its `timer` role tells screenreaders not to read each change. Say what
 * matters yourself, such as with a Toast on "ended".
 *
 * Style it through its part, and its states.
 *
 * @attr {boolean} [autoplay=false] - Starts it as soon as it's on the page, as a native `<video>`'s `autoplay` does.
 * @attr {boolean} [countdown=false] - Shows the time that's left of `duration`, rather than the time that's passed.
 * @attr {number} [duration] - How many seconds it runs for before it stops and dispatches "ended". It counts up for as long as it plays when unset.
 * @attr {TimerFormatOptions} [format-options] - Formats it with `Intl.DurationFormat`, in the language of the nearest `lang`, using these options, such as `{ style: 'long' }`. The attribute is the options as JSON. It's `{ style: 'digital', hoursDisplay: 'auto' }` when unset, such as "01:05". `fractionalDigits` shows fractions of a second, and has it render as often.
 *
 * @csspart time - The time, its text how long has passed or, with countdown, how long is left
 *
 * @cssstate ended - While it's at the end of its `duration`.
 * @cssstate paused - While it's paused, as a native `<video>` matches `:paused`.
 * @cssstate playing - While it's playing, as a native `<video>` matches `:playing`.
 *
 * @fires {Event} ended - When it reaches the end of its `duration`, after "pause", as a native `<video>`'s does.
 * @fires {Event} pause - When it's paused, by `pause()` or by reaching the end of its `duration`, as a native `<video>`'s does.
 * @fires {Event} play - When `play()` starts it, as a native `<video>`'s does.
 * @fires {Event} timeupdate - As the time it shows changes while it plays, as a native `<video>`'s does. Setting `currentTime` doesn't dispatch it.
 *
 * @prop {number} currentTime - How many seconds have passed, as a native `<video>`'s `currentTime` is. Set it to skip ahead or back, or to 0 to start again. It's kept between 0 and `duration`.
 *
 * @readonly
 * @prop {boolean} ended - Whether it's at the end of its `duration`, as a native `<video>`'s `ended` is.
 *
 * @readonly
 * @prop {boolean} paused - Whether it's paused, as a native `<video>`'s `paused` is. It starts out paused, unless it has `autoplay`.
 *
 * @method pause - Pauses it, as a native `<video>`'s `pause()` does, and dispatches "pause".
 * @method play - Starts it, as a native `<video>`'s `play()` does, and dispatches "play". It starts again from the beginning when it has ended.
 */
export default class Timer extends LitElement {
  /**
   * Starts it as soon as it's on the page, as a native `<video>`'s
   * `autoplay` does.
   */
  @property({ reflect: true, type: Boolean })
  autoplay = false;

  /**
   * Shows the time that's left of `duration`, rather than the time that's
   * passed.
   */
  @property({ reflect: true, type: Boolean })
  countdown = false;

  /**
   * How many seconds it runs for before it stops and dispatches "ended". It
   * counts up for as long as it plays when unset.
   */
  @property({ reflect: true, type: Number })
  duration?: number;

  /**
   * Formats it with `Intl.DurationFormat`, in the language of the nearest
   * `lang`, using these options, such as `{ style: 'long' }`. The attribute
   * is the options as JSON. It's `{ style: 'digital', hoursDisplay: 'auto' }`
   * when unset, such as "01:05". `fractionalDigits` shows fractions of a
   * second, and has it render as often.
   */
  @property({ attribute: 'format-options', converter: formatOptionsConverter })
  formatOptions?: TimerFormatOptions;

  /** @internal Which version of Slab this is, for debugging. Not public API. */
  @property({ reflect: true })
  readonly version: string = slab.version;

  /**
   * How many seconds have passed, as a native `<video>`'s `currentTime` is.
   * Set it to skip ahead or back, or to 0 to start again. It's kept between
   * 0 and `duration`.
   *
   * @default 0
   */
  get currentTime(): number {
    return this.#elapsed / 1000;
  }

  set currentTime(value: number) {
    // As a native `<video>`'s does.
    if (!Number.isFinite(value)) {
      throw new TypeError(
        "Failed to set the 'currentTime' property on 'Timer': The provided double value is non-finite.",
      );
    }

    this.#offset = Math.min(Math.max(value * 1000, 0), this.#durationMs);

    if (this.#startedAt !== undefined) {
      this.#startedAt = performance.now();
    }

    this.#updateStates();
    this.requestUpdate();
  }

  /**
   * Whether it's at the end of its `duration`, as a native `<video>`'s
   * `ended` is.
   */
  get ended(): boolean {
    return this.#elapsed >= this.#durationMs;
  }

  /**
   * Whether it's paused, as a native `<video>`'s `paused` is. It starts out
   * paused, unless it has `autoplay`.
   */
  get paused(): boolean {
    return this.#startedAt === undefined;
  }

  override connectedCallback() {
    super.connectedCallback();

    if (this.autoplay && !this.#isAutoplayed) {
      this.#isAutoplayed = true;
      this.play();
    }

    // Its timeout was cleared while it was disconnected.
    this.requestUpdate();
  }

  override disconnectedCallback() {
    super.disconnectedCallback();
    clearTimeout(this.#timeout);
  }

  /**
   * Pauses it, as a native `<video>`'s `pause()` does, and dispatches
   * "pause".
   */
  pause(): void {
    if (this.paused) {
      return;
    }

    this.#offset = this.#elapsed;
    this.#startedAt = undefined;
    this.#updateStates();
    this.requestUpdate();

    this.dispatchEvent(new Event('pause', { bubbles: true, composed: true }));
  }

  /**
   * Starts it, as a native `<video>`'s `play()` does, and dispatches "play".
   * It starts again from the beginning when it has ended.
   */
  play(): void {
    if (!this.paused) {
      return;
    }

    if (this.ended) {
      this.#offset = 0;
    }

    this.#startedAt = performance.now();
    this.#updateStates();
    this.requestUpdate();

    this.dispatchEvent(new Event('play', { bubbles: true, composed: true }));
  }

  override render() {
    const step = this.#step;
    const elapsed = this.#elapsed;

    // What's shown is whole steps: the time that's passed rounded down, as a
    // stopwatch does, or the time that's left rounded up, so a countdown
    // shows "00:01" for its last second and "00:00" only once it's ended.
    const shown =
      (this.#isCountingDown
        ? Math.ceil((this.#durationMs - elapsed) / step)
        : Math.floor(elapsed / step)) * step;

    const hours = Math.floor(shown / hour);
    const minutes = Math.floor((shown % hour) / minute);
    const seconds = Math.floor((shown % minute) / second);
    const milliseconds = Math.round(shown % second);

    // A duration string, such as "PT1H1M5S", with the units that are 0 left
    // out but for seconds.
    const dateTime = [
      'PT',
      hours ? String(hours) + 'H' : '',
      minutes ? String(minutes) + 'M' : '',
      String((seconds * 1000 + milliseconds) / 1000) + 'S',
    ].join('');

    return html`<time datetime=${dateTime} part="time" role="timer"
      ><!-- The time, its text how long has passed or, with countdown, how long is left -->${this.#format(
        {
          hours,
          minutes,
          seconds,
          milliseconds,
        },
      )}</time
    >`;
  }

  override updated(changes: PropertyValues<this>) {
    if (changes.has('duration')) {
      this.#offset = Math.min(this.#offset, this.#durationMs);
      this.#updateStates();
    }

    clearTimeout(this.#timeout);

    if (this.paused || !this.isConnected) {
      return;
    }

    const elapsed = this.#elapsed;
    const step = this.#step;

    // Until the time shown next changes, or it ends, whichever is first.
    const untilChange = this.#isCountingDown
      ? (this.#durationMs - elapsed) % step || step
      : step - (elapsed % step);

    this.#timeout = setTimeout(
      () => {
        this.#onTick();
      },
      Math.max(Math.min(untilChange, this.#durationMs - elapsed), 0) + 1,
    );
  }

  constructor() {
    super();
    this.#internals = this.attachInternals();
    this.#internals.states.add('paused');
  }

  #formatter?: { key: string; value: Intl.DurationFormat };

  #internals: ElementInternals;

  #isAutoplayed = false;

  // Milliseconds that passed before it last started playing.
  #offset = 0;

  // When it last started playing, from `performance.now()`. Unset while it's
  // paused.
  #startedAt?: number;

  #timeout?: ReturnType<typeof setTimeout>;

  // A countdown with no `duration` has nothing to count down from, so it
  // counts up.
  get #isCountingDown(): boolean {
    return this.countdown && Number.isFinite(this.#durationMs);
  }

  get #durationMs(): number {
    // Removing the attribute sets it to `null`, and one that isn't a number
    // to `NaN`. Neither ends.
    return Number.isFinite(this.duration)
      ? Math.max(Number(this.duration), 0) * 1000
      : Infinity;
  }

  get #elapsed(): number {
    return Math.min(
      this.#startedAt === undefined
        ? this.#offset
        : this.#offset + performance.now() - this.#startedAt,
      this.#durationMs,
    );
  }

  // How often, in milliseconds, the time it shows changes: every second, or
  // every fraction of one that `fractionalDigits` shows, down to hundredths.
  // Thousandths would change faster than a screen does.
  get #step(): number {
    const digits = Math.min(this.formatOptions?.fractionalDigits ?? 0, 2);

    return 1000 / 10 ** digits;
  }

  #format(duration: {
    hours: number;
    milliseconds: number;
    minutes: number;
    seconds: number;
  }) {
    // `Intl.DurationFormat` is in Chrome 129, Firefox 136 and Safari 16.4.
    // Older browsers get plain digits, such as "01:05", and no options.
    /* v8 ignore next 7 */
    if (typeof Intl.DurationFormat !== 'function') {
      const { hours, minutes, seconds } = duration;
      const pad = (value: number) => String(value).padStart(2, '0');

      return `${hours ? `${hours}:` : ''}${pad(minutes)}:${pad(seconds)}`;
    }

    // Slab's own type is looser about which unit takes which style, and
    // `Intl.DurationFormat` throws on one a unit doesn't take, as it does
    // for anything else invalid.
    const options = {
      style: 'digital',
      hoursDisplay: 'auto',
      ...this.formatOptions,
    } as Intl.DurationFormatOptions;

    const locale = localeOf(this);
    const key = JSON.stringify([locale, options]);

    if (this.#formatter?.key !== key) {
      this.#formatter = {
        key,
        value: new Intl.DurationFormat(locale, options),
      };
    }

    // A style other than "digital" leaves out units that are 0, which leaves
    // nothing at all when they all are.
    return (
      this.#formatter.value.format(duration) ||
      new Intl.DurationFormat(locale, {
        ...options,
        secondsDisplay: 'always',
      }).format(duration)
    );
  }

  #onTick() {
    if (!this.ended) {
      this.requestUpdate();

      this.dispatchEvent(
        new Event('timeupdate', { bubbles: true, composed: true }),
      );

      return;
    }

    // In the order a native `<video>` dispatches them when it ends.
    this.#offset = this.#durationMs;
    this.#startedAt = undefined;
    this.#updateStates();
    this.requestUpdate();

    this.dispatchEvent(
      new Event('timeupdate', { bubbles: true, composed: true }),
    );

    this.dispatchEvent(new Event('pause', { bubbles: true, composed: true }));
    this.dispatchEvent(new Event('ended', { bubbles: true, composed: true }));
  }

  #updateStates() {
    if (this.paused) {
      this.#internals.states.add('paused');
      this.#internals.states.delete('playing');
    } else {
      this.#internals.states.add('playing');
      this.#internals.states.delete('paused');
    }

    if (this.ended) {
      this.#internals.states.add('ended');
    } else {
      this.#internals.states.delete('ended');
    }
  }
}
