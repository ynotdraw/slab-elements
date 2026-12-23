---
'slab-elements': minor
---

Adds Media Controls, `<slab-media-controls>`: controls you can style for the `<video>` or `<audio>` you slot into it. A play button, a seek slider, the time and duration, a mute button, a volume slider, a captions button that shows when the media has captions, and a full screen button for video. Each is a native button or range input, in a group that `label` names, and they follow the media however it changes, from them or from your code. Clicking a video plays or pauses it, and the seek slider's arrow keys move five seconds.

Give the media element `controls` and the browser's own show until Media Controls is defined. Each button's text has an attribute, such as `play-label`, and a slot for an icon in its place, such as `play-icon`. Style it with `:state(playing)`, `:state(muted)`, `:state(captions)`, `:state(fullscreen)` and the like, and fill the sliders with `--media-controls-played`, `--media-controls-buffered` and `--media-controls-volume`.
