// The music showcase's player. Nothing makes a sound: it keeps time as a
// player would, moves the Sliders along, and goes to the next song in the
// queue's order, whatever order it's been dragged into.

type Tagged = HTMLElement & Record<string, any>;

const time = (seconds: number) => {
  const whole = Math.max(0, Math.round(seconds));

  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, '0')}`;
};

// Starts the player on a page that has one, once. The module can load after
// the first "astro:page-load", so it also looks as soon as it runs.
const started = new WeakSet<HTMLElement>();

const startOnPage = () => {
  const root = document.querySelector<HTMLElement>('[data-music]');

  if (root && !started.has(root)) {
    started.add(root);
    void start(root);
  }
};

document.addEventListener('astro:page-load', startOnPage);
startOnPage();

async function start(root: HTMLElement) {
  await Promise.all(
    [
      'slab-floating-panel',
      'slab-marquee',
      'slab-slider',
      'slab-sortable-list',
      'slab-toggle-button',
    ].map((tag) => customElements.whenDefined(tag)),
  );

  const $ = (selector: string) => root.querySelector(selector) as Tagged;
  const $$ = (selector: string) => [...root.querySelectorAll<Tagged>(selector)];

  const queue = $('[data-mu-queue]');
  const seeks = $$('[data-mu-seek]');
  const plays = $$('[data-mu-play]');
  const volume = $('[data-mu-volume]');
  const mute = $('[data-mu-mute]');
  const shuffle = $('[data-mu-shuffle]');
  const repeat = $('[data-mu-repeat]');

  let current = queue.items[0] as Tagged;
  let position = 0;
  let playing = false;
  let timer: ReturnType<typeof setInterval> | undefined;

  const length = () => Number(current.dataset.seconds);

  // The part of a Slider's track that's filled, which its input's
  // pseudo-elements draw from.
  const fill = (slider: Tagged) => {
    const max = Number(slider.getAttribute('max') ?? 100);

    slider.style.setProperty(
      '--fill',
      `${(slider.valueAsNumber / max) * 100}%`,
    );
  };

  const renderTime = () => {
    for (const seek of seeks) {
      // Not while it's being dragged, so it stays under the pointer.
      if (!seek.matches(':active')) {
        seek.value = String(Math.floor(position));
      }

      fill(seek);
    }

    $('[data-mu-elapsed]').textContent = time(position);
    $('[data-mu-remaining]').textContent = `-${time(length() - position)}`;
  };

  const renderSong = () => {
    const title = current.getAttribute('label');
    const artist = current.dataset.artist;
    const style = getComputedStyle(current);

    root.style.setProperty('--mu-a', style.getPropertyValue('--a'));
    root.style.setProperty('--mu-b', style.getPropertyValue('--b'));

    for (const ticker of $$('slab-marquee > [data-mu-ticker]')) {
      ticker.textContent = `${title} · ${artist}`;
    }

    for (const seek of seeks) {
      seek.setAttribute('max', String(length()));
      seek.formatValue = (value: number) =>
        `${time(value)} of ${time(length())}`;
    }

    for (const item of queue.items as Tagged[]) {
      item.classList.toggle('mu-current', item === current);
    }

    renderTime();
  };

  const renderSummary = () => {
    const items = queue.items as Tagged[];
    const seconds = items.reduce(
      (sum, item) => sum + Number(item.dataset.seconds),
      0,
    );

    $('[data-mu-summary]').textContent =
      `${items.length} songs, ${Math.round(seconds / 60)} min`;
  };

  const play = (next: boolean) => {
    playing = next;
    root.toggleAttribute('data-playing', playing);

    for (const button of plays) {
      button.pressed = playing;
    }

    clearInterval(timer);

    if (playing) {
      timer = setInterval(() => {
        if (!root.isConnected) {
          clearInterval(timer);
          return;
        }

        position += 1;

        if (position >= length()) {
          go(repeat.pressed ? 0 : 1);
        } else {
          renderTime();
        }
      }, 1000);
    }
  };

  // Moves through the queue by `step` songs from the current one, or picks
  // one at random when Shuffle is on.
  const go = (step: number) => {
    const items = queue.items as Tagged[];
    const index = items.indexOf(current);

    if (step !== 0 && shuffle.pressed && items.length > 1) {
      const others = items.filter((item) => item !== current);

      current = others[Math.floor(Math.random() * others.length)]!;
    } else {
      current = items[(index + step + items.length) % items.length]!;
    }

    position = 0;
    renderSong();
  };

  for (const button of plays) {
    button.addEventListener('change', () => {
      play(button.pressed);
    });
  }

  $('[data-mu-previous]').addEventListener('click', () => {
    // Back to the start of the song, unless it's only just started.
    if (position > 3) {
      position = 0;
      renderTime();
    } else {
      go(-1);
    }
  });

  $('[data-mu-next]').addEventListener('click', () => {
    go(1);
  });

  for (const seek of seeks) {
    seek.addEventListener('input', () => {
      position = seek.valueAsNumber;
      renderTime();
    });
  }

  volume.formatValue = (value: number) => `${value}%`;
  fill(volume);

  volume.addEventListener('input', () => {
    fill(volume);

    if (mute.pressed && volume.valueAsNumber > 0) {
      mute.pressed = false;
    }
  });

  // Muting keeps where the volume was, to go back to.
  let unmuted = volume.value;

  mute.addEventListener('change', () => {
    if (mute.pressed) {
      unmuted = volume.value;
      volume.value = '0';
    } else {
      volume.value = unmuted === '0' ? '50' : unmuted;
    }

    fill(volume);
  });

  queue.addEventListener('click', (event: Event) => {
    const pick = (event.target as Element).closest('[data-mu-pick]');

    if (pick) {
      current = pick.closest('slab-sortable-list-item') as Tagged;
      position = 0;
      renderSong();
      play(true);
    }
  });

  queue.addEventListener('change', renderSummary);

  document.addEventListener(
    'astro:before-swap',
    () => {
      clearInterval(timer);
    },
    { once: true },
  );

  renderSong();
  renderSummary();
}
