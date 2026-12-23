---
title: Media Controls
group: Data
element: '<button> + <input type=range>'
tags: [slab-media-controls]
summary: 'Play, seek, volume, captions and full screen controls you can style, around your own video or audio element.'
example: |
  <slab-styled-media-controls class="video-player" label="Crane at dusk">
    <video controls playsinline poster="/examples/crane-at-dusk-poster.jpg" preload="metadata" src="/examples/crane-at-dusk.mp4">
      <track kind="captions" label="English" src="/examples/crane-at-dusk.vtt" srclang="en" />
    </video>

    <svg aria-hidden="true" slot="play-icon" viewBox="0 0 24 24"><path d="M8 5v14l11-7z" fill="currentColor" /></svg>
    <svg aria-hidden="true" slot="pause-icon" viewBox="0 0 24 24"><path d="M6 5h4v14H6zm8 0h4v14h-4z" fill="currentColor" /></svg>
    <svg aria-hidden="true" slot="mute-icon" viewBox="0 0 24 24"><path d="M4 9v6h4l5 4V5L8 9z" fill="currentColor" /><path d="M16 8.5a5 5 0 0 1 0 7" fill="none" stroke="currentColor" stroke-linecap="round" stroke-width="2" /></svg>
    <svg aria-hidden="true" slot="unmute-icon" viewBox="0 0 24 24"><path d="M4 9v6h4l5 4V5L8 9z" fill="currentColor" /><path d="m16 9.5 5 5m0-5-5 5" fill="none" stroke="currentColor" stroke-linecap="round" stroke-width="2" /></svg>
    <svg aria-hidden="true" slot="captions-icon" viewBox="0 0 24 24"><rect fill="none" height="14" rx="2" stroke="currentColor" stroke-width="2" width="18" x="3" y="5" /><path d="M10.5 10.2a2 2 0 1 0 0 3.6m6-3.6a2 2 0 1 0 0 3.6" fill="none" stroke="currentColor" stroke-linecap="round" stroke-width="2" /></svg>
    <svg aria-hidden="true" slot="fullscreen-icon" viewBox="0 0 24 24"><path d="M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2" /></svg>
    <svg aria-hidden="true" slot="exit-fullscreen-icon" viewBox="0 0 24 24"><path d="M9 4v5H4m16 0h-5V4m0 16v-5h5M4 15h5v5" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2" /></svg>
  </slab-styled-media-controls>
usage: |
  <slab-media-controls label="Product tour">
    <video controls src="tour.mp4">
      <track kind="captions" src="tour.vtt" srclang="en" />
    </video>
  </slab-media-controls>
---

Slot a `<video>` or an `<audio>` into Media Controls and it adds controls after it: a play button, a seek slider, the time and duration, a mute button, a volume slider, a captions button, and a full screen button. Each is a native `<button>` or range `<input>`, in a group that `label` names, "Media controls" when unset.

The media element stays yours. Its sources, `<track>`s, `poster`, `preload`, `loop` and the rest go on it, and so does your code: call `play()` on it, set its `currentTime`, and listen for its events. The controls follow it however it changes, and `media` is the element.

Give it `controls`, as in the example, and a page whose script hasn't loaded yet shows the browser's own controls. Media Controls turns them off once it's defined, and turns them back on if the element is taken out.

## The controls

- The play button reads "Play" or "Pause", for what it does. Clicking a video does the same.
- The seek slider goes from the start to the end. Screenreaders read it as "1 minute, 5 seconds of 3 minutes". It's disabled until the duration is known, and for a live stream.
- The time is two `<time>` elements, `::part(current-time)` and `::part(duration)`, written the way the reader's language writes a duration, such as "01:05". The duration is left out until it's known, and for a live stream.
- The mute button reads "Mute" or "Unmute". The volume slider is at 0 while the media is muted, and turning it all the way down mutes it, so the mute button brings back the volume it had. iPhone and iPad don't let a page set the volume, which their own buttons set, so there the volume slider is hidden and the mute button stays.
- The captions button shows when the media has a `captions` or `subtitles` track. It turns on the first one, or the one it last turned off, and it's pressed while one shows.
- The full screen button shows for a video, where the browser can make an element full screen. It makes Media Controls full screen rather than the video, so your controls come along.

Each button's text can be changed with an attribute, and each takes an icon in its place, in a slot named like the attribute: `play-label` and `play-icon`, `pause-label` and `pause-icon`, and so on for `mute`, `unmute`, `captions`, `fullscreen` and `exit-fullscreen`. The text stays the button's name, so leave the icon without one of its own. `seek-label` and `volume-label` name the sliders.

Any other control your design doesn't need can be hidden with `display: none`.

## Styling

Style each control through its part, and the whole through its states: `:state(playing)` or `:state(paused)`, `:state(ended)`, `:state(muted)`, `:state(waiting)` while the media waits for data to play, `:state(captions)` while captions show, and `:state(fullscreen)`.

The sliders are range inputs, so style their tracks and thumbs with `::-webkit-slider-runnable-track`, `::-moz-range-track` and the like, as the styled example does. A track can't be filled from its own value in Chromium or Safari, so Media Controls sets custom properties on the sliders for a fill of your own: `--media-controls-played` and `--media-controls-buffered` on `::part(seek)`, how much has played and loaded as percentages, and `--media-controls-volume` on `::part(volume)`.

```css
slab-media-controls::part(seek) {
  background: linear-gradient(
    to right,
    red var(--media-controls-played),
    gray var(--media-controls-played) var(--media-controls-buffered),
    lightgray var(--media-controls-buffered)
  );
}
```

Full screen, Media Controls is a column, and its video takes the space the controls leave.

## Keyboard

| Key                 | What it does                                                   |
| ------------------- | -------------------------------------------------------------- |
| Tab                 | Moves through the controls.                                    |
| Enter, Space        | On a button, plays or pauses, mutes, shows captions and so on. |
| Left/Right, Up/Down | On the seek slider, seeks back or ahead five seconds.          |
| Home, End           | On the seek slider, seeks to the start or the end.             |
| Left/Right, Up/Down | On the volume slider, turns it down or up.                     |
