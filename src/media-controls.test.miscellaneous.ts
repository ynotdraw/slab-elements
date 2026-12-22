import { html } from 'lit';
import { expect, test, type Page } from './playwright/test.js';
import { silence } from './playwright/media.js';
import type MediaControls from './media-controls.js';

// The states it matches, of those it has.
function states(page: Page) {
  return page
    .locator('slab-media-controls')
    .evaluate((element) =>
      [
        'captions',
        'ended',
        'fullscreen',
        'muted',
        'paused',
        'playing',
        'waiting',
      ].filter((state) => element.matches(`:state(${state})`)),
    );
}

test(
  'turns off the browser’s controls, and back on when its media is taken out',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      ({ silence }) =>
        html`<slab-media-controls>
          <video controls src=${silence(5)}></video>
        </slab-media-controls>`,
      { silence },
    );

    const video = page.locator('video');

    expect(
      await video.evaluate((element: HTMLMediaElement) => element.controls),
    ).toBe(false);

    await video.evaluate((element) => {
      document.body.append(element);
    });

    await expect
      .poll(() =>
        video.evaluate((element: HTMLMediaElement) => element.controls),
      )
      .toBe(true);

    await expect(page.getByRole('button', { name: 'Play' })).toBeDisabled();
  },
);

test(
  'has its media as `media`',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      ({ silence }) =>
        html`<slab-media-controls>
          <p>Not media</p>
          <audio src=${silence(5)}></audio>
        </slab-media-controls>`,
      { silence },
    );

    expect(
      await page
        .locator('slab-media-controls')
        .evaluate(
          (element: MediaControls) =>
            element.media === element.querySelector('audio'),
        ),
    ).toBe(true);

    await page.locator('audio').evaluate((element) => {
      element.remove();
    });

    await expect
      .poll(() =>
        page
          .locator('slab-media-controls')
          .evaluate((element: MediaControls) => element.media),
      )
      .toBeNull();
  },
);

test(
  'follows its media when it changes from code',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      ({ silence }) =>
        html`<slab-media-controls>
          <audio src=${silence(30)}></audio>
        </slab-media-controls>`,
      { silence },
    );

    const audio = page.locator('audio');

    await audio.evaluate((element: HTMLMediaElement) => element.play());
    await expect(page.getByRole('button', { name: 'Pause' })).toBeVisible();
    await expect.poll(() => states(page)).toStrictEqual(['playing']);

    await audio.evaluate((element: HTMLMediaElement) => {
      element.muted = true;
    });

    await expect(page.getByRole('button', { name: 'Unmute' })).toBeVisible();

    await expect.poll(() => states(page)).toStrictEqual(['muted', 'playing']);

    await audio.evaluate((element: HTMLMediaElement) => {
      element.muted = false;
      element.volume = 0.25;
      element.pause();
      element.currentTime = 20;
    });

    await expect(page.getByRole('slider', { name: 'Volume' })).toHaveValue(
      '0.25',
    );

    await expect(page.getByRole('slider', { name: 'Seek' })).toHaveValue('20');
    await expect(page.locator('[part~="current-time"]')).toHaveText('00:20');
    await expect.poll(() => states(page)).toStrictEqual(['paused']);
  },
);

test(
  'follows media that replaces its media, and stops following the old',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      ({ silence }) =>
        html`<slab-media-controls>
            <audio id="first" src=${silence(5)}></audio>
          </slab-media-controls>
          <audio id="second" src=${silence(9)}></audio>`,
      { silence },
    );

    await expect(page.locator('[part~="duration"]')).toHaveText('00:05');

    // A handle, since it's no longer on the page once replaced.
    const first = await page.locator('#first').elementHandle();

    await page.locator('#second').evaluate((element) => {
      document.querySelector('#first')?.replaceWith(element);
    });

    await expect(page.locator('[part~="duration"]')).toHaveText('00:09');

    await first?.evaluate((element: HTMLAudioElement) => {
      element.muted = true;
    });

    await page.locator('#second').evaluate((element: HTMLAudioElement) => {
      element.volume = 0.5;
    });

    await expect(page.getByRole('slider', { name: 'Volume' })).toHaveValue(
      '0.5',
    );

    await expect(page.getByRole('button', { name: 'Mute' })).toBeVisible();
  },
);

test(
  'keeps following its media when it is moved',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      ({ silence }) =>
        html`<slab-media-controls>
            <audio src=${silence(30)}></audio>
          </slab-media-controls>
          <div></div>`,
      { silence },
    );

    await page.locator('slab-media-controls').evaluate((element) => {
      document.querySelector('div')?.append(element);
    });

    await page.locator('audio').evaluate((element: HTMLMediaElement) => {
      element.muted = true;
    });

    await expect(page.getByRole('button', { name: 'Unmute' })).toBeVisible();
  },
);

test(
  'matches `:state(waiting)` while its media waits for data to play',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      ({ silence }) =>
        html`<slab-media-controls>
          <audio src=${silence(30)}></audio>
        </slab-media-controls>`,
      { silence },
    );

    const audio = page.locator('audio');

    await audio.evaluate((element: HTMLMediaElement) => element.play());
    await expect.poll(() => states(page)).toStrictEqual(['playing']);

    await audio.evaluate((element) => {
      element.dispatchEvent(new Event('waiting'));
    });

    await expect.poll(() => states(page)).toStrictEqual(['playing', 'waiting']);

    await audio.evaluate((element) => {
      element.dispatchEvent(new Event('playing'));
    });

    await expect.poll(() => states(page)).toStrictEqual(['playing']);

    await audio.evaluate((element: HTMLMediaElement) => {
      element.dispatchEvent(new Event('waiting'));
      element.pause();
    });

    await expect.poll(() => states(page)).toStrictEqual(['paused']);
  },
);

test(
  'stops waiting when its media is replaced',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      ({ silence }) =>
        html`<slab-media-controls>
          <audio id="first" src=${silence(5)}></audio>
          <audio id="second" src=${silence(5)}></audio>
        </slab-media-controls>`,
      { silence },
    );

    await page.locator('#first').evaluate((element) => {
      element.dispatchEvent(new Event('waiting'));
    });

    await expect.poll(() => states(page)).toStrictEqual(['paused', 'waiting']);

    await page.locator('#first').evaluate((element) => {
      element.remove();
    });

    await expect.poll(() => states(page)).toStrictEqual(['paused']);

    expect(
      await page
        .locator('slab-media-controls')
        .evaluate((element: MediaControls) => element.media?.id),
    ).toBe('second');
  },
);

test(
  'says how much of its media has loaded and played',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      ({ silence }) =>
        html`<slab-media-controls>
          <audio preload="auto" src=${silence(20)}></audio>
        </slab-media-controls>`,
      { silence },
    );

    const seek = page.getByRole('slider', { name: 'Seek' });

    await page.locator('audio').evaluate((element: HTMLMediaElement) => {
      element.currentTime = 5;
    });

    await expect(seek).toHaveAttribute('style', /--media-controls-played: 25%/);

    await expect(seek).toHaveAttribute(
      'style',
      /--media-controls-buffered: 100%/,
    );
  },
);

test(
  'shows its captions button while its media has captions',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      ({ silence }) =>
        html`<slab-media-controls>
          <video src=${silence(5)}></video>
        </slab-media-controls>`,
      { silence },
    );

    const button = page.getByRole('button', { name: 'Captions' });

    await expect(button).toBeHidden();

    await page.locator('video').evaluate((element) => {
      const track = document.createElement('track');
      track.kind = 'captions';
      element.append(track);
    });

    await expect(button).toBeVisible();

    await page.locator('track').evaluate((element) => {
      element.remove();
    });

    await expect(button).toBeHidden();
  },
);

test(
  'follows full screen from code',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      ({ silence }) =>
        html`<slab-media-controls>
          <video src=${silence(5)}></video>
        </slab-media-controls>`,
      { silence },
    );

    await page.getByRole('button', { name: 'Full screen' }).click();
    await expect.poll(() => states(page)).toContain('fullscreen');

    await page.evaluate(() => document.exitFullscreen());

    await expect(
      page.getByRole('button', { name: 'Full screen' }),
    ).toBeVisible();

    await expect.poll(() => states(page)).not.toContain('fullscreen');
  },
);
