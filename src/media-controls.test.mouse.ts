import { html } from 'lit';
import { expect, test, type Page } from './playwright/test.js';
import { silence } from './playwright/media.js';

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
  'plays and pauses its media when its play button is clicked',
  { tag: '@mouse' },
  async ({ render, page }) => {
    await render(
      ({ silence }) =>
        html`<slab-media-controls>
          <audio src=${silence(30)}></audio>
        </slab-media-controls>`,
      { silence },
    );

    const audio = page.locator('audio');

    await expect.poll(() => states(page)).toStrictEqual(['paused']);

    await page.getByRole('button', { name: 'Play' }).click();
    await expect(page.getByRole('button', { name: 'Pause' })).toBeVisible();
    await expect.poll(() => states(page)).toStrictEqual(['playing']);

    expect(
      await audio.evaluate((element: HTMLMediaElement) => element.paused),
    ).toBe(false);

    await page.getByRole('button', { name: 'Pause' }).click();
    await expect(page.getByRole('button', { name: 'Play' })).toBeVisible();
    await expect.poll(() => states(page)).toStrictEqual(['paused']);

    expect(
      await audio.evaluate((element: HTMLMediaElement) => element.paused),
    ).toBe(true);
  },
);

test(
  'plays and pauses its video when the video is clicked',
  { tag: '@mouse' },
  async ({ render, page }) => {
    await render(
      ({ silence }) =>
        html`<slab-media-controls>
          <video src=${silence(30)} style="block-size: 100px"></video>
        </slab-media-controls>`,
      { silence },
    );

    await page.locator('video').click();
    await expect(page.getByRole('button', { name: 'Pause' })).toBeVisible();

    await page.locator('video').click();
    await expect(page.getByRole('button', { name: 'Play' })).toBeVisible();
  },
);

test(
  'does not play its media when another of its children is clicked',
  { tag: '@mouse' },
  async ({ render, page }) => {
    await render(
      ({ silence }) =>
        html`<slab-media-controls>
          <video src=${silence(30)}></video>
          <p>Transcript</p>
        </slab-media-controls>`,
      { silence },
    );

    await page.getByText('Transcript').click();
    await expect(page.getByRole('button', { name: 'Play' })).toBeVisible();
  },
);

test(
  'plays from the start once its media has ended',
  { tag: '@mouse' },
  async ({ render, page }) => {
    await render(
      ({ silence }) =>
        html`<slab-media-controls>
          <audio src=${silence(30)}></audio>
        </slab-media-controls>`,
      { silence },
    );

    const audio = page.locator('audio');

    // Near its end, so it ends soon, and plays for long once it starts again.
    await expect(page.locator('[part~="duration"]')).toHaveText('00:30');

    await audio.evaluate((element: HTMLMediaElement) => {
      element.currentTime = 29.5;
    });

    await page.getByRole('button', { name: 'Play' }).click();
    await expect.poll(() => states(page)).toStrictEqual(['ended', 'paused']);
    await expect(page.getByRole('button', { name: 'Play' })).toBeVisible();

    await page.getByRole('button', { name: 'Play' }).click();
    await expect(page.getByRole('button', { name: 'Pause' })).toBeVisible();

    expect(
      await audio.evaluate((element: HTMLMediaElement) => element.currentTime),
    ).toBeLessThan(10);
  },
);

test(
  'is left paused when its media can not play',
  { tag: '@mouse' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-media-controls>
          <audio src="data:audio/wav;base64,AAAA"></audio>
        </slab-media-controls>`,
    );

    await page.getByRole('button', { name: 'Play' }).click();

    await expect
      .poll(() =>
        page
          .locator('audio')
          .evaluate((audio: HTMLMediaElement) => audio.error),
      )
      .not.toBeNull();

    await expect(page.getByRole('button', { name: 'Play' })).toBeVisible();
  },
);

test(
  'mutes and unmutes its media when its mute button is clicked',
  { tag: '@mouse' },
  async ({ render, page }) => {
    await render(
      ({ silence }) =>
        html`<slab-media-controls>
          <audio src=${silence(5)}></audio>
        </slab-media-controls>`,
      { silence },
    );

    const volume = page.getByRole('slider', { name: 'Volume' });

    await page.getByRole('button', { name: 'Mute' }).click();
    await expect(page.getByRole('button', { name: 'Unmute' })).toBeVisible();
    await expect.poll(() => states(page)).toStrictEqual(['muted', 'paused']);
    await expect(volume).toHaveValue('0');
    await expect(volume).toHaveAttribute('aria-valuetext', '0%');

    expect(
      await page
        .locator('audio')
        .evaluate((audio: HTMLMediaElement) => audio.muted),
    ).toBe(true);

    await page.getByRole('button', { name: 'Unmute' }).click();
    await expect(page.getByRole('button', { name: 'Mute' })).toBeVisible();
    await expect.poll(() => states(page)).toStrictEqual(['paused']);
    await expect(volume).toHaveValue('1');
  },
);

test(
  'turns the volume up when its media is unmuted at a volume of 0',
  { tag: '@mouse' },
  async ({ render, page }) => {
    await render(
      ({ silence }) =>
        html`<slab-media-controls>
          <audio src=${silence(5)}></audio>
        </slab-media-controls>`,
      { silence },
    );

    await page.locator('audio').evaluate((audio: HTMLMediaElement) => {
      audio.volume = 0;
      audio.muted = true;
    });

    await page.getByRole('button', { name: 'Unmute' }).click();

    expect(
      await page
        .locator('audio')
        .evaluate((audio: HTMLMediaElement) => audio.volume),
    ).toBe(1);
  },
);

test(
  'sets the volume of its media with its volume slider',
  { tag: '@mouse' },
  async ({ render, page }) => {
    await render(
      ({ silence }) =>
        html`<slab-media-controls>
          <audio src=${silence(5)}></audio>
        </slab-media-controls>`,
      { silence },
    );

    const audio = page.locator('audio');
    const volume = page.getByRole('slider', { name: 'Volume' });
    const box = await volume.boundingBox();

    // Halfway along.
    await page.mouse.click(
      Number(box?.x) + Number(box?.width) / 2,
      Number(box?.y) + Number(box?.height) / 2,
    );

    await expect
      .poll(() => audio.evaluate((element: HTMLMediaElement) => element.volume))
      .toBe(0.5);

    await expect(volume).toHaveAttribute('aria-valuetext', '50%');

    await expect(volume).toHaveAttribute(
      'style',
      /--media-controls-volume: 50%/,
    );

    // All the way down mutes it, and leaves its volume as it was. Dragged
    // past the start, since a click at its very edge lands on the thumb's
    // half-width rather than 0 in some browsers.
    await page.mouse.move(
      Number(box?.x) + Number(box?.width) / 2,
      Number(box?.y) + Number(box?.height) / 2,
    );

    await page.mouse.down();

    await page.mouse.move(
      Number(box?.x) - 20,
      Number(box?.y) + Number(box?.height) / 2,
      { steps: 5 },
    );

    await page.mouse.up();

    await expect(page.getByRole('button', { name: 'Unmute' })).toBeVisible();

    // The drag passed through lower volumes on its way to 0, and the last of
    // them is kept.
    const kept = await audio.evaluate(
      (element: HTMLMediaElement) => element.volume,
    );

    expect(kept).toBeGreaterThan(0);
    expect(kept).toBeLessThanOrEqual(0.5);

    await page.getByRole('button', { name: 'Unmute' }).click();

    // Close to it rather than equal, since WebKit keeps the volume as a 32-bit
    // float and the input snaps it to its step.
    await expect
      .poll(() =>
        volume.evaluate((element: HTMLInputElement) => element.valueAsNumber),
      )
      .toBeCloseTo(kept);

    // Turning it up unmutes it.
    await page.getByRole('button', { name: 'Mute' }).click();

    await page.mouse.click(
      Number(box?.x) + Number(box?.width) - 1,
      Number(box?.y) + Number(box?.height) / 2,
    );

    await expect(page.getByRole('button', { name: 'Mute' })).toBeVisible();

    expect(
      await audio.evaluate((element: HTMLMediaElement) => element.volume),
    ).toBeGreaterThan(0.5);
  },
);

test(
  'seeks its media with its seek slider',
  { tag: '@mouse' },
  async ({ render, page }) => {
    await render(
      ({ silence }) =>
        html`<slab-media-controls style="inline-size: 600px">
          <audio src=${silence(60)}></audio>
        </slab-media-controls>`,
      { silence },
    );

    const seek = page.getByRole('slider', { name: 'Seek' });
    await expect(seek).toBeEnabled();

    const box = await seek.boundingBox();

    await page.mouse.click(
      Number(box?.x) + Number(box?.width) / 2,
      Number(box?.y) + Number(box?.height) / 2,
    );

    await expect
      .poll(() =>
        page
          .locator('audio')
          .evaluate((audio: HTMLMediaElement) => audio.currentTime),
      )
      .toBeGreaterThan(25);

    await expect(page.locator('[part~="current-time"]')).toHaveText(
      /00:[23]\d/,
    );

    await expect(seek).toHaveAttribute(
      'style',
      /--media-controls-played: [1-9]/,
    );
  },
);

test(
  'shows and hides captions when its captions button is clicked',
  { tag: '@mouse' },
  async ({ render, page }) => {
    await render(
      ({ silence }) =>
        html`<slab-media-controls>
          <video src=${silence(5)}></video>
        </slab-media-controls>`,
      { silence },
    );

    const video = page.locator('video');

    await video.evaluate((element: HTMLVideoElement) => {
      element.addTextTrack('metadata');
      element.addTextTrack('captions', 'English', 'en');
      element.addTextTrack('subtitles', 'Français', 'fr');
    });

    const modes = () =>
      video.evaluate((element: HTMLMediaElement) =>
        [...element.textTracks].map(({ mode }) => mode),
      );

    const button = page.getByRole('button', { name: 'Captions' });

    // The first captions track.
    await button.click();
    await expect(button).toHaveAttribute('aria-pressed', 'true');
    await expect.poll(() => states(page)).toStrictEqual(['captions', 'paused']);
    expect(await modes()).toStrictEqual(['hidden', 'showing', 'hidden']);

    await button.click();
    await expect(button).toHaveAttribute('aria-pressed', 'false');
    await expect.poll(() => states(page)).toStrictEqual(['paused']);
    expect(await modes()).toStrictEqual(['hidden', 'disabled', 'hidden']);

    // The one it turned off, after another was shown from code.
    await video.evaluate((element: HTMLMediaElement) => {
      const [, english, french] = element.textTracks;

      if (english && french) {
        english.mode = 'disabled';
        french.mode = 'showing';
      }
    });

    await expect(button).toHaveAttribute('aria-pressed', 'true');
    await button.click();
    await button.click();
    expect(await modes()).toStrictEqual(['hidden', 'disabled', 'showing']);
  },
);

test(
  'makes itself full screen when its full screen button is clicked',
  { tag: '@mouse' },
  async ({ render, page }) => {
    await render(
      ({ silence }) =>
        html`<slab-media-controls>
          <video src=${silence(5)}></video>
        </slab-media-controls>`,
      { silence },
    );

    await page.getByRole('button', { name: 'Full screen' }).click();

    await expect(
      page.getByRole('button', { name: 'Exit full screen' }),
    ).toBeVisible();

    await expect
      .poll(() => states(page))
      .toStrictEqual(['fullscreen', 'paused']);

    expect(
      await page
        .locator('slab-media-controls')
        .evaluate((element) => document.fullscreenElement === element),
    ).toBe(true);

    await page.getByRole('button', { name: 'Exit full screen' }).click();

    await expect(
      page.getByRole('button', { name: 'Full screen' }),
    ).toBeVisible();

    await expect.poll(() => states(page)).toStrictEqual(['paused']);
  },
);

test(
  'goes in and out of full screen in a shadow root',
  { tag: '@mouse' },
  async ({ render, page }) => {
    await render(() => html`<div></div>`);

    // Rendered into the shadow root once it's defined.
    await page.evaluate(async (path) => {
      await import(path);

      const root = document.querySelector('div')?.attachShadow({
        mode: 'open',
      });

      const controls = document.createElement('slab-media-controls');

      controls.append(document.createElement('video'));
      root?.append(controls);
    }, '/src/media-controls.ts');

    await page.getByRole('button', { name: 'Full screen' }).click();

    await expect(
      page.getByRole('button', { name: 'Exit full screen' }),
    ).toBeVisible();

    await expect.poll(() => states(page)).toContain('fullscreen');
    await page.getByRole('button', { name: 'Exit full screen' }).click();

    await expect(
      page.getByRole('button', { name: 'Full screen' }),
    ).toBeVisible();

    await expect.poll(() => states(page)).not.toContain('fullscreen');
  },
);
