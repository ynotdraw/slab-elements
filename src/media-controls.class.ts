import {
  html,
  nothing,
  type CSSResultGroup,
  type CSSResultOrNative,
} from 'lit';
import { property, state } from 'lit/decorators.js';
import { styleMap } from 'lit/directives/style-map.js';
import LitElement from './library/lit-element.js';
import { localeOf } from './library/format.js';
import slab from './library/version.js';
import StringsController, { mediaControlsStrings } from './library/strings.js';
import styles from './media-controls.styles.js';

// How far, in seconds, an arrow key moves the seek slider, as most players
// do. Its own step would be a second, which takes a long time to get anywhere.
const seekStep = 5;

// The media element events that change what the controls show.
const mediaEvents = [
  'durationchange',
  'emptied',
  'ended',
  'loadedmetadata',
  'pause',
  'play',
  'playing',
  'progress',
  'ratechange',
  'seeked',
  'seeking',
  'timeupdate',
  'volumechange',
  'waiting',
] as const;

// The kinds of text track the captions button shows and hides.
function isCaptions(track: TextTrack) {
  return track.kind === 'captions' || track.kind === 'subtitles';
}

function percent(value: number) {
  return `${Math.min(Math.max(value, 0), 1) * 100}%`;
}

/**
 * Controls with no visual styles for the `<video>` or `<audio>` slotted into
 * it: a button that plays and pauses it, a slider that seeks, its time and
 * duration, a button that mutes it and a slider for its volume, a button that
 * shows and hides its captions, and a button that makes a video full screen.
 *
 * The media element is the page's own, so its sources, `<track>`s,
 * `preload`, `poster` and the rest are set on it, and its properties, methods
 * and events are the ones to use from code. The controls follow it however it
 * changes, from them or from code, and `media` is the element.
 *
 * Give the media element `controls`, and a page whose script hasn't run yet
 * shows the browser's own. Media Controls turns them off once it's defined,
 * and back on if the element is taken out of it.
 *
 * Each control is a native `<button>` or range `<input>` in a group named by
 * `label`, so the keyboard and screenreaders treat them as they do any
 * other. The buttons say what they do, such as "Play" or "Mute", and each
 * takes an icon in place of its text, in a slot named like its label
 * attribute. The seek slider's left and right arrow keys move five seconds,
 * and screenreaders read its value as "1 minute, 5 seconds of 3 minutes".
 * Clicking a video plays or pauses it.
 *
 * The captions button shows when the media has a captions or subtitles
 * track, and turns on the first, or the one it last turned off. The full
 * screen button shows for a video where the browser can make an element full
 * screen. It makes Media Controls full screen rather than the video, so the
 * controls come along.
 *
 * Style it through its parts and its states. The seek slider has
 * `--media-controls-played` and `--media-controls-buffered`, how much of the
 * media has played and loaded as percentages, and the volume slider
 * `--media-controls-volume`, for a fill of your own. The volume slider is
 * hidden where the browser doesn't let a page set the volume, as on iPhone
 * and iPad, whose own buttons set it. Any other control a design doesn't
 * want can be hidden with `display: none`.
 *
 * @attr {string} [captions-label] - The captions button's text, and its name when an icon is slotted into `captions-icon`. "Captions" in English when unset. It's a toggle button, pressed while captions show.
 * @attr {string} [exit-fullscreen-label] - The full screen button's text while it's full screen, and its name when an icon is slotted into `exit-fullscreen-icon`. "Exit full screen" in English when unset.
 * @attr {string} [fullscreen-label] - The full screen button's text, and its name when an icon is slotted into `fullscreen-icon`. "Full screen" in English when unset.
 * @attr {string} [label] - Names the group of controls. "Media controls" in English when unset.
 * @attr {string} [mute-label] - The mute button's text while it's not muted, and its name when an icon is slotted into `mute-icon`. "Mute" in English when unset.
 * @attr {string} [pause-label] - The play button's text while it's playing, and its name when an icon is slotted into `pause-icon`. "Pause" in English when unset.
 * @attr {string} [play-label] - The play button's text while it's paused, and its name when an icon is slotted into `play-icon`. "Play" in English when unset.
 * @attr {string} [seek-label] - Names the seek slider. "Seek" in English when unset.
 * @attr {string} [unmute-label] - The mute button's text while it's muted, and its name when an icon is slotted into `unmute-icon`. "Unmute" in English when unset.
 * @attr {string} [volume-label] - Names the volume slider. "Volume" in English when unset.
 *
 * @slot {HTMLMediaElement} - The `<video>` or `<audio>` the controls are for
 * @slot {Element} [captions-icon] - An icon to show in the captions button, in place of its text, such as an SVG. The button is still named by its captions-label.
 * @slot {Element} [exit-fullscreen-icon] - An icon to show in the full screen button while it's full screen, in place of its text, such as an SVG. The button is still named by its exit-fullscreen-label.
 * @slot {Element} [fullscreen-icon] - An icon to show in the full screen button, in place of its text, such as an SVG. The button is still named by its fullscreen-label.
 * @slot {Element} [mute-icon] - An icon to show in the mute button while the media isn't muted, in place of its text, such as an SVG. The button is still named by its mute-label.
 * @slot {Element} [pause-icon] - An icon to show in the play button while the media plays, in place of its text, such as an SVG. The button is still named by its pause-label.
 * @slot {Element} [play-icon] - An icon to show in the play button while the media is paused, in place of its text, such as an SVG. The button is still named by its play-label.
 * @slot {Element} [unmute-icon] - An icon to show in the mute button while the media is muted, in place of its text, such as an SVG. The button is still named by its unmute-label.
 *
 * @csspart captions-button - The button that shows and hides captions. It's left out while the media has no captions or subtitles track.
 * @csspart controls - The controls, after the media
 * @csspart current-time - How far into the media it is
 * @csspart duration - How long the media is. It's left out while that's not known, and for a live stream, which doesn't end.
 * @csspart fullscreen-button - The button that makes it full screen. It's left out for audio, and where the browser can't make an element full screen.
 * @csspart mute-button - The button that mutes and unmutes the media
 * @csspart play-button - The button that plays and pauses the media
 * @csspart seek - The slider that seeks, from the start of the media to its end. It has `--media-controls-played` and `--media-controls-buffered`, how much has played and loaded as percentages.
 * @csspart time - The time, then the duration when it's known
 * @csspart volume - The volume slider. It's at 0 while the media is muted. It has `--media-controls-volume`, the volume as a percentage. It's hidden where the browser doesn't let a page set the volume, as on iPhone and iPad.
 *
 * @cssstate captions - While its media's captions show.
 * @cssstate ended - While its media has ended, as a native `<video>`'s `ended` says.
 * @cssstate fullscreen - While it's full screen.
 * @cssstate muted - While its media is muted, as a native `<video>` matches `:muted`.
 * @cssstate paused - While its media is paused, as a native `<video>` matches `:paused`. It is without media, too.
 * @cssstate playing - While its media is playing, as a native `<video>` matches `:playing`.
 * @cssstate waiting - While its media is playing but waiting for data to go on, as a native `<video>` matches `:buffering`.
 *
 * @readonly
 * @prop {HTMLMediaElement | null} media - The `<video>` or `<audio>` slotted into it, or `null` when there's none.
 */
export default class MediaControls extends LitElement {
  /**
   * The captions button's text, and its name when an icon is slotted into
   * `captions-icon`. "Captions" in English when unset. It's a toggle button,
   * pressed while captions show.
   */
  @property({ attribute: 'captions-label', reflect: true })
  captionsLabel?: string;

  /**
   * The full screen button's text while it's full screen, and its name when
   * an icon is slotted into `exit-fullscreen-icon`. "Exit full screen" in
   * English when unset.
   */
  @property({ attribute: 'exit-fullscreen-label', reflect: true })
  exitFullscreenLabel?: string;

  /**
   * The full screen button's text, and its name when an icon is slotted into
   * `fullscreen-icon`. "Full screen" in English when unset.
   */
  @property({ attribute: 'fullscreen-label', reflect: true })
  fullscreenLabel?: string;

  /**
   * Names the group of controls. "Media controls" in English when unset.
   */
  @property({ reflect: true })
  label?: string;

  /**
   * The mute button's text while it's not muted, and its name when an icon
   * is slotted into `mute-icon`. "Mute" in English when unset.
   */
  @property({ attribute: 'mute-label', reflect: true })
  muteLabel?: string;

  /**
   * The play button's text while it's playing, and its name when an icon is
   * slotted into `pause-icon`. "Pause" in English when unset.
   */
  @property({ attribute: 'pause-label', reflect: true })
  pauseLabel?: string;

  /**
   * The play button's text while it's paused, and its name when an icon is
   * slotted into `play-icon`. "Play" in English when unset.
   */
  @property({ attribute: 'play-label', reflect: true })
  playLabel?: string;

  /**
   * Names the seek slider. "Seek" in English when unset.
   */
  @property({ attribute: 'seek-label', reflect: true })
  seekLabel?: string;

  /**
   * The mute button's text while it's muted, and its name when an icon is
   * slotted into `unmute-icon`. "Unmute" in English when unset.
   */
  @property({ attribute: 'unmute-label', reflect: true })
  unmuteLabel?: string;

  /** @internal Which version of Slab this is, for debugging. Not public API. */
  @property({ reflect: true })
  readonly version: string = slab.version;

  /**
   * Names the volume slider. "Volume" in English when unset.
   */
  @property({ attribute: 'volume-label', reflect: true })
  volumeLabel?: string;

  /**
   * The `<video>` or `<audio>` slotted into it, or `null` when there's none.
   */
  get media(): HTMLMediaElement | null {
    return this.#media ?? null;
  }

  override connectedCallback() {
    super.connectedCallback();
    document.addEventListener('fullscreenchange', this.#onFullscreenChange);
    this.#checkVolume();

    // Its slot has the same media element when it's moved, and dispatches no
    // "slotchange" for it. The first time, the first "slotchange" does it.
    if (this.#media) {
      this.#attach(this.#media);
    }
  }

  override disconnectedCallback() {
    super.disconnectedCallback();
    document.removeEventListener('fullscreenchange', this.#onFullscreenChange);

    if (this.#media) {
      this.#detach(this.#media);
    }
  }

  override render() {
    const strings = this.#strings.value;
    const media = this.#media;

    const duration = media?.duration ?? NaN;
    const hasDuration = Number.isFinite(duration) && duration > 0;
    const time = media?.currentTime ?? 0;
    const isPaused = media?.paused ?? true;
    const isMuted = media?.muted ?? false;
    const volume = isMuted ? 0 : (media?.volume ?? 1);
    const tracks = this.#captionsTracks();
    const hasCaptions = tracks.length > 0;
    const isShowingCaptions = tracks.some(({ mode }) => mode === 'showing');

    const canFullscreen =
      media?.localName === 'video' && document.fullscreenEnabled;

    const isFullscreen = this.#isFullscreen();

    // On the buttons as well as in them, so each is still its button's name
    // when an icon is slotted in place of the text.
    const playLabel = this.playLabel ?? strings.mediaControlsPlay;
    const pauseLabel = this.pauseLabel ?? strings.mediaControlsPause;
    const muteLabel = this.muteLabel ?? strings.mediaControlsMute;
    const unmuteLabel = this.unmuteLabel ?? strings.mediaControlsUnmute;

    const volumeLabel = this.volumeLabel ?? strings.mediaControlsVolume;
    const captionsLabel = this.captionsLabel ?? strings.mediaControlsCaptions;

    const fullscreenLabel =
      this.fullscreenLabel ?? strings.mediaControlsFullscreen;

    const exitFullscreenLabel =
      this.exitFullscreenLabel ?? strings.mediaControlsExitFullscreen;

    // A click on a video plays or pauses it, as its keyboard equivalent, the
    // play button, does.
    // eslint-disable-next-line lit-a11y/click-events-have-key-events
    return html`<slot
        @click=${this.#onSlotClick}
        @slotchange=${this.#onSlotChange}
      >
        <!--
          The \`<video>\` or \`<audio>\` the controls are for
          @type {HTMLMediaElement}
        -->
      </slot>

      <div
        aria-label=${this.label ?? strings.mediaControls}
        part="controls"
        role="group"
      >
        <!-- The controls, after the media -->
        <button
          aria-label=${isPaused ? playLabel : pauseLabel}
          part="play-button"
          type="button"
          ?disabled=${!media}
          @click=${this.#onPlayButtonClick}
        >
          <!-- The button that plays and pauses the media -->
          ${
            isPaused
              ? html`<slot name="play-icon">
                  <!--
                    An icon to show in the play button while the media is paused, in place of its text, such as an SVG. The button is still named by its play-label.
                    @type {Element}
                  -->
                  ${playLabel}
                </slot>`
              : html`<slot name="pause-icon">
                  <!--
                    An icon to show in the play button while the media plays, in place of its text, such as an SVG. The button is still named by its pause-label.
                    @type {Element}
                  -->
                  ${pauseLabel}
                </slot>`
          }
        </button>

        <input
          aria-label=${this.seekLabel ?? strings.mediaControlsSeek}
          aria-valuetext=${
            hasDuration
              ? strings.mediaControlsTime(
                  this.#format(time, 'long'),
                  this.#format(duration, 'long'),
                )
              : this.#format(time, 'long')
          }
          max=${hasDuration ? duration : 0}
          min="0"
          part="seek"
          .step=${'any'}
          style=${styleMap({
            '--media-controls-buffered': percent(
              media && hasDuration ? this.#bufferedEnd(media) / duration : 0,
            ),
            '--media-controls-played': percent(
              hasDuration ? time / duration : 0,
            ),
          })}
          type="range"
          .value=${String(time)}
          ?disabled=${!hasDuration}
          @input=${this.#onSeekInput}
          @keydown=${this.#onSeekKeyDown}
        />

        <span part="time">
          <!-- The time, then the duration when it's known -->
          <time datetime=${this.#datetime(time)} part="current-time">
            <!-- How far into the media it is -->
            ${this.#format(time, 'digital')}
          </time>
          ${
            Number.isFinite(duration)
              ? html`/
                  <time datetime=${this.#datetime(duration)} part="duration">
                    <!-- How long the media is. It's left out while that's not known, and for a live stream, which doesn't end. -->
                    ${this.#format(duration, 'digital')}
                  </time>`
              : nothing
          }
        </span>

        <button
          aria-label=${isMuted ? unmuteLabel : muteLabel}
          part="mute-button"
          type="button"
          ?disabled=${!media}
          @click=${this.#onMuteButtonClick}
        >
          <!-- The button that mutes and unmutes the media -->
          ${
            isMuted
              ? html`<slot name="unmute-icon">
                  <!--
                    An icon to show in the mute button while the media is muted, in place of its text, such as an SVG. The button is still named by its unmute-label.
                    @type {Element}
                  -->
                  ${unmuteLabel}
                </slot>`
              : html`<slot name="mute-icon">
                  <!--
                    An icon to show in the mute button while the media isn't muted, in place of its text, such as an SVG. The button is still named by its mute-label.
                    @type {Element}
                  -->
                  ${muteLabel}
                </slot>`
          }
        </button>

        <input
          aria-label=${volumeLabel}
          aria-valuetext=${new Intl.NumberFormat(localeOf(this), {
            style: 'percent',
          }).format(volume)}
          max="1"
          min="0"
          part="volume"
          step="0.05"
          style=${styleMap({ '--media-controls-volume': percent(volume) })}
          type="range"
          .value=${String(volume)}
          ?disabled=${!media}
          @input=${this.#onVolumeInput}
        />
        ${
          hasCaptions
            ? html`<button
                aria-label=${captionsLabel}
                aria-pressed=${isShowingCaptions ? 'true' : 'false'}
                part="captions-button"
                type="button"
                @click=${this.#onCaptionsButtonClick}
              >
                <!-- The button that shows and hides captions. It's left out while the media has no captions or subtitles track. -->
                <slot name="captions-icon">
                  <!--
                    An icon to show in the captions button, in place of its text, such as an SVG. The button is still named by its captions-label.
                    @type {Element}
                  -->
                  ${captionsLabel}
                </slot>
              </button>`
            : nothing
        }
        ${
          canFullscreen
            ? html`<button
                aria-label=${isFullscreen ? exitFullscreenLabel : fullscreenLabel}
                part="fullscreen-button"
                type="button"
                @click=${this.#onFullscreenButtonClick}
              >
                <!-- The button that makes it full screen. It's left out for audio, and where the browser can't make an element full screen. -->
                ${
                  isFullscreen
                    ? html`<slot name="exit-fullscreen-icon">
                        <!--
                          An icon to show in the full screen button while it's full screen, in place of its text, such as an SVG. The button is still named by its exit-fullscreen-label.
                          @type {Element}
                        -->
                        ${exitFullscreenLabel}
                      </slot>`
                    : html`<slot name="fullscreen-icon">
                        <!--
                          An icon to show in the full screen button, in place of its text, such as an SVG. The button is still named by its fullscreen-label.
                          @type {Element}
                        -->
                        ${fullscreenLabel}
                      </slot>`
                }
              </button>`
            : nothing
        }
      </div>`;
  }

  override updated() {
    const media = this.#media;
    const tracks = this.#captionsTracks();

    this.#setState(
      'captions',
      tracks.some(({ mode }) => mode === 'showing'),
    );

    this.#setState('ended', media?.ended ?? false);
    this.#setState('fullscreen', this.#isFullscreen());
    this.#setState('muted', media?.muted ?? false);
    this.#setState('paused', media?.paused ?? true);
    this.#setState('playing', media ? !media.paused : false);

    // Slab's own, for hiding the volume slider where it can't set the volume.
    this.#setState('private-fixed-volume', !this.canSetVolume);
    this.#setState('waiting', this.isWaiting);
  }

  // Functional styles go in here rather than in `styles`, so a subclass that
  // sets its own `styles` keeps them.
  protected static override finalizeStyles(
    subclassStyles: CSSResultGroup = [],
  ): CSSResultOrNative[] {
    return super.finalizeStyles([styles, subclassStyles]);
  }

  // Whether the browser lets a page set the volume. iPhone and iPad don't:
  // their own buttons set it, and the media's stays at 1.
  @state()
  private canSetVolume = true;

  // Whether the media is waiting for data to go on playing, between its
  // "waiting" event and its next "playing", or until it's paused.
  @state()
  private isWaiting = false;

  #formatters = new Map<string, Intl.DurationFormat>();

  #hadControls = false;

  #internals = this.attachInternals();

  // The captions track the button last turned off, to turn on again.
  #lastCaptions?: TextTrack;

  #media?: HTMLMediaElement;

  #strings = new StringsController(this, mediaControlsStrings);

  #onCaptionsButtonClick = () => {
    const tracks = this.#captionsTracks();
    const showing = tracks.filter(({ mode }) => mode === 'showing');

    if (showing.length > 0) {
      this.#lastCaptions = showing[0];

      for (const track of showing) {
        track.mode = 'disabled';
      }
    } else {
      // The button only shows when there's a track.
      const track =
        this.#lastCaptions && tracks.includes(this.#lastCaptions)
          ? this.#lastCaptions
          : tracks[0];

      if (track) {
        track.mode = 'showing';
      }
    }
  };

  #onFullscreenButtonClick = () => {
    if (this.#isFullscreen()) {
      void document.exitFullscreen();
    } else {
      void this.requestFullscreen();
    }
  };

  #onFullscreenChange = () => {
    this.requestUpdate();
  };

  #onMediaEvent = (event: Event) => {
    if (event.type === 'waiting') {
      this.isWaiting = true;
    } else if (['emptied', 'pause', 'playing'].includes(event.type)) {
      this.isWaiting = false;
    }

    this.requestUpdate();
  };

  #onMuteButtonClick = () => {
    // The button is disabled without media.
    if (this.#media) {
      this.#media.muted = !this.#media.muted;

      // Turned all the way down, the volume slider muted it and left the
      // volume where it was, so unmuting goes back to that. But where it was
      // muted at a volume of 0, unmuting it would leave it silent.
      if (!this.#media.muted && this.#media.volume === 0) {
        this.#media.volume = 1;
      }
    }
  };

  #onPlayButtonClick = () => {
    // The button is disabled without media.
    if (this.#media) {
      this.#togglePlaying(this.#media);
    }
  };

  #onSeekInput = (event: Event) => {
    // The slider is disabled without media.
    if (this.#media) {
      this.#media.currentTime = (
        event.target as HTMLInputElement
      ).valueAsNumber;
    }
  };

  #onSeekKeyDown = (event: KeyboardEvent) => {
    const media = this.#media;
    const isRtl = this.matches(':dir(rtl)');

    const directions: Record<string, number> = {
      ArrowDown: -1,
      ArrowLeft: isRtl ? 1 : -1,
      ArrowRight: isRtl ? -1 : 1,
      ArrowUp: 1,
    };

    const direction = directions[event.key];

    // The slider is disabled without media.
    if (direction === undefined || !media) {
      return;
    }

    event.preventDefault();

    media.currentTime = Math.min(
      Math.max(media.currentTime + direction * seekStep, 0),
      media.duration,
    );
  };

  #onSlotChange = (event: Event) => {
    const media = (event.target as HTMLSlotElement)
      .assignedElements()
      .find((element) => element instanceof HTMLMediaElement);

    if (media === this.#media) {
      return;
    }

    if (this.#media) {
      this.#detach(this.#media);
    }

    this.#media = media;
    this.#lastCaptions = undefined;
    this.isWaiting = false;

    if (media) {
      this.#attach(media);
    }

    this.requestUpdate();
  };

  // Clicking a video plays or pauses it, as it does in most players. Audio
  // has nothing to click without the browser's own controls.
  #onSlotClick = (event: Event) => {
    if (this.#media && event.target === this.#media) {
      this.#togglePlaying(this.#media);
    }
  };

  #onTracksChange = () => {
    this.requestUpdate();
  };

  #onVolumeInput = (event: Event) => {
    const media = this.#media;
    const volume = (event.target as HTMLInputElement).valueAsNumber;

    // The slider is disabled without media. All the way down mutes it and
    // leaves the volume where it was, so the mute button can bring it back.
    if (media && volume === 0) {
      media.muted = true;
    } else if (media) {
      media.volume = volume;
      media.muted = false;
    }
  };

  #attach(media: HTMLMediaElement) {
    this.#hadControls = media.controls;
    media.controls = false;

    for (const type of mediaEvents) {
      media.addEventListener(type, this.#onMediaEvent);
    }

    for (const type of ['addtrack', 'change', 'removetrack']) {
      media.textTracks.addEventListener(type, this.#onTracksChange);
    }
  }

  // How far the media has loaded, in seconds: the end of the last buffered
  // range that starts where it's playing or before.
  #bufferedEnd(media: HTMLMediaElement) {
    const { buffered, currentTime } = media;
    let end = 0;

    for (let index = 0; index < buffered.length; index++) {
      if (buffered.start(index) <= currentTime) {
        end = Math.max(end, buffered.end(index));
      }
    }

    return end;
  }

  #captionsTracks() {
    return this.#media
      ? [...this.#media.textTracks].filter((track) => isCaptions(track))
      : [];
  }

  // Sets the volume of media of its own and reads it back, as video.js does.
  // iPhone and iPad ignore it, but only a moment later since iOS 15, so it's
  // read again then.
  #checkVolume() {
    const probe = document.createElement('audio');
    const volume = 0.5;

    probe.volume = volume;
    this.canSetVolume = probe.volume === volume;

    setTimeout(() => {
      this.canSetVolume &&= probe.volume === volume;
    });
  }

  #datetime(seconds: number) {
    return `PT${Math.floor(Math.max(seconds, 0))}S`;
  }

  #detach(media: HTMLMediaElement) {
    media.controls = this.#hadControls;

    for (const type of mediaEvents) {
      media.removeEventListener(type, this.#onMediaEvent);
    }

    for (const type of ['addtrack', 'change', 'removetrack']) {
      media.textTracks.removeEventListener(type, this.#onTracksChange);
    }
  }

  #format(seconds: number, style: 'digital' | 'long') {
    // Only finite times and durations are formatted.
    const whole = Math.floor(Math.max(seconds, 0));

    const duration = {
      hours: Math.floor(whole / 3600),
      minutes: Math.floor((whole % 3600) / 60),
      seconds: whole % 60,
    };

    // `Intl.DurationFormat` is in Chrome 129, Firefox 136 and Safari 16.4.
    // Older browsers get plain digits, such as "1:05", for both.
    /* v8 ignore next 6 */
    if (typeof Intl.DurationFormat !== 'function') {
      const { hours, minutes, seconds } = duration;
      const pad = (value: number) => String(value).padStart(2, '0');

      return `${hours ? `${hours}:${pad(minutes)}` : minutes}:${pad(seconds)}`;
    }

    // "long" leaves out units that are 0, which leaves nothing at all at
    // the start, so there it says the seconds.
    const options: Intl.DurationFormatOptions =
      style === 'digital'
        ? { hoursDisplay: 'auto', style }
        : { secondsDisplay: whole === 0 ? 'always' : 'auto', style };

    const locale = localeOf(this);
    const key = JSON.stringify([locale, options]);
    let formatter = this.#formatters.get(key);

    if (!formatter) {
      formatter = new Intl.DurationFormat(locale, options);
      this.#formatters.set(key, formatter);
    }

    return formatter.format(duration);
  }

  // From its root rather than the document, which only knows the outermost
  // host when it's in a shadow root.
  #isFullscreen() {
    const root = this.getRootNode() as Document | ShadowRoot;

    return root.fullscreenElement === this;
  }

  #setState(name: string, isOn: boolean) {
    if (isOn) {
      this.#internals.states.add(name);
    } else {
      this.#internals.states.delete(name);
    }
  }

  #togglePlaying(media: HTMLMediaElement) {
    if (media.paused || media.ended) {
      // It rejects when the browser won't play it, such as one with no
      // source it can play, which the media element says with its own
      // "error" event.
      media.play().catch(() => {
        this.requestUpdate();
      });
    } else {
      media.pause();
    }
  }
}
