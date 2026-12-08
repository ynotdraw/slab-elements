---
title: Timer
group: Data
element: '<time role=timer>'
tags: [slab-timer]
summary: 'A stopwatch, or a countdown from a duration, that you play and pause the way you would a video.'
example: |
  <div class="stack">
    <div>Slump test</div>
    <slab-styled-timer id="timer-example" countdown duration="90"></slab-styled-timer>
    <div style="display: flex; flex-wrap: wrap; gap: 0.5rem">
      <button class="styled-button styled-button--primary" type="button" data-play="timer-example">Start</button>
      <button class="styled-button" type="button" data-pause="timer-example">Pause</button>
      <button class="styled-button" type="button" data-reset="timer-example">Reset</button>
    </div>
  </div>
usage: |
  <slab-timer countdown duration="300"></slab-timer>
---

There's no native timer element, so Timer is controlled the way a native `<video>` is. `play()` starts it and `pause()` stops it. `currentTime` is how many seconds have passed, and setting it skips ahead or back, so `timer.currentTime = 0` starts it again. `paused` and `ended` say where it is, and it dispatches "play", "pause", "timeupdate" and "ended" as a `<video>` does. `autoplay` starts it as soon as it's on the page.

With no `duration` it's a stopwatch, and counts up for as long as it plays. Set `duration` in seconds, and it stops there and dispatches "pause" and then "ended". Add `countdown` to show the time that's left rather than the time that's passed. Played again once it has ended, it starts over from 0.

<slab-tabs class="frameworks-tabs" label="Framework">
<slab-tabs-tab panel="React">React</slab-tabs-tab>
<slab-tabs-tab panel="Lit">Lit</slab-tabs-tab>
<slab-tabs-tab panel="Vue">Vue</slab-tabs-tab>
<slab-tabs-tab panel="Svelte">Svelte</slab-tabs-tab>
<slab-tabs-tab panel="Ember">Ember</slab-tabs-tab>
<slab-tabs-tab panel="HTML">HTML</slab-tabs-tab>

<slab-tabs-panel name="React">

```jsx
import { useRef } from 'react';

export function SlumpTest() {
  const timer = useRef(null);

  function onEnded() {
    // Tell the user, such as with a Toast.
  }

  return (
    <>
      <slab-timer
        countdown
        duration={90}
        onended={onEnded}
        ref={timer}
      ></slab-timer>
      <button type="button" onClick={() => timer.current.play()}>
        Start
      </button>
      <button type="button" onClick={() => timer.current.pause()}>
        Pause
      </button>
      <button
        type="button"
        onClick={() => {
          timer.current.pause();
          timer.current.currentTime = 0;
        }}
      >
        Reset
      </button>
    </>
  );
}
```

</slab-tabs-panel>

<slab-tabs-panel name="Lit">

```ts
#timerRef = createRef<Timer>();

#onEnded() {
  // Tell the user, such as with a Toast.
}

#reset() {
  const timer = this.#timerRef.value;

  if (timer) {
    timer.pause();
    timer.currentTime = 0;
  }
}

render() {
  return html`
    <slab-timer
      countdown
      duration="90"
      @ended=${this.#onEnded}
      ${ref(this.#timerRef)}
    ></slab-timer>
    <button type="button" @click=${() => this.#timerRef.value?.play()}>
      Start
    </button>
    <button type="button" @click=${() => this.#timerRef.value?.pause()}>
      Pause
    </button>
    <button type="button" @click=${this.#reset}>Reset</button>
  `;
}
```

</slab-tabs-panel>

<slab-tabs-panel name="Vue">

```vue
<script setup>
import { useTemplateRef } from 'vue';

const timer = useTemplateRef('timer');

function onEnded() {
  // Tell the user, such as with a Toast.
}

function reset() {
  timer.value.pause();
  timer.value.currentTime = 0;
}
</script>

<template>
  <slab-timer
    ref="timer"
    countdown
    :duration="90"
    @ended="onEnded"
  ></slab-timer>
  <button type="button" @click="timer.play()">Start</button>
  <button type="button" @click="timer.pause()">Pause</button>
  <button type="button" @click="reset">Reset</button>
</template>
```

</slab-tabs-panel>

<slab-tabs-panel name="Svelte">

```svelte
<script>
  let timer;

  function onended() {
    // Tell the user, such as with a Toast.
  }

  function reset() {
    timer.pause();
    timer.currentTime = 0;
  }
</script>

<slab-timer bind:this={timer} countdown duration={90} {onended}></slab-timer>
<button type="button" onclick={() => timer.play()}>Start</button>
<button type="button" onclick={() => timer.pause()}>Pause</button>
<button type="button" onclick={reset}>Reset</button>
```

</slab-tabs-panel>

<slab-tabs-panel name="Ember">

```gjs
import Component from '@glimmer/component';
import { on } from '@ember/modifier';
import { modifier } from 'ember-modifier';

export default class SlumpTest extends Component {
  timer = null;

  setTimer = modifier((element) => {
    this.timer = element;
  });

  play = () => this.timer.play();

  pause = () => this.timer.pause();

  reset = () => {
    this.timer.pause();
    this.timer.currentTime = 0;
  };

  onEnded = () => {
    // Tell the user, such as with a Toast.
  };

  <template>
    <slab-timer
      countdown
      duration="90"
      {{on "ended" this.onEnded}}
      {{this.setTimer}}
    ></slab-timer>
    <button type="button" {{on "click" this.play}}>Start</button>
    <button type="button" {{on "click" this.pause}}>Pause</button>
    <button type="button" {{on "click" this.reset}}>Reset</button>
  </template>
}
```

</slab-tabs-panel>

<slab-tabs-panel name="HTML">

```js
start.addEventListener('click', () => timer.play());
pause.addEventListener('click', () => timer.pause());

reset.addEventListener('click', () => {
  timer.pause();
  timer.currentTime = 0;
});

timer.addEventListener('ended', () => {
  // Tell the user, such as with a Toast.
});
```

</slab-tabs-panel>

</slab-tabs>

It keeps time from the clock rather than by counting ticks, so it stays right when a background tab slows its timers, and keeps going while it's off the page. It renders again only when the time it shows changes, which is every second unless it shows fractions of one. "timeupdate" is dispatched each time.

It's formatted with [`Intl.DurationFormat`](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Intl/DurationFormat/DurationFormat#options), in the language of the nearest `lang`, or the browser's when there's none. It's digits, such as "01:05", with hours once there are any, such as "1:01:05". Set `format-options` to `Intl.DurationFormat` options as JSON, or the `formatOptions` property to the object. `{"style":"long"}` writes "1 minute, 5 seconds", and `{"fractionalDigits":2}` adds hundredths, such as "00:05.23", for a stopwatch. It renders hundredths at most, however many digits it shows. Browsers without `Intl.DurationFormat`, Chrome before 129 and Firefox before 136, show plain digits instead, and leave out fractions.

It renders a `<time>` with the `timer` role, whose `datetime` is the time it shows as a duration, such as "PT1M5S". The `timer` role tells screenreaders not to read every change, which would drown out everything else. When the time matters, say so yourself, such as with a [Toast](/components/toast/) on "ended". Style it through its `time` part, and `:state(playing)`, `:state(paused)` and `:state(ended)`, as a `<video>` matches `:playing` and `:paused`.
