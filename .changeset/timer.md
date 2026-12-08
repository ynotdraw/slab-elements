---
'slab-elements': minor
---

Adds Timer, `<slab-timer>`: a stopwatch, or a countdown with `countdown` and a `duration` in seconds. It's controlled the way a native `<video>` is, there being no native timer: `play()`, `pause()`, `currentTime` (set it to 0 to start again), `paused`, `ended` and `autoplay`, and it dispatches "play", "pause", "timeupdate" and "ended". It matches `:state(playing)`, `:state(paused)` and `:state(ended)`.

It keeps time from the clock, so a background tab's slowed timers don't make it drift, and renders only when the time it shows changes. It renders a `<time role=timer>`, formatted with `Intl.DurationFormat` in the nearest `lang`, such as "01:05". Pass `format-options` for another style, such as `{"style":"long"}`, or `{"fractionalDigits":2}` for hundredths.
