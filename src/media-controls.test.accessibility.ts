import { html } from 'lit';
import { expect, test } from './playwright/test.js';
import { silence } from './playwright/media.js';

test('is accessible', { tag: '@accessibility' }, async ({ render, page }) => {
  await render(
    ({ silence }) =>
      html`<slab-media-controls>
        <video src=${silence(65)}></video>
      </slab-media-controls>`,
    { silence },
  );

  await page.locator('video').evaluate((video: HTMLVideoElement) => {
    video.addTextTrack('captions', 'English', 'en');
  });

  await expect(page.getByRole('button', { name: 'Captions' })).toBeVisible();
  await expect(page).toBeAccessible('slab-media-controls');
});

test(
  'is a group of buttons and sliders for its media',
  { tag: '@accessibility' },
  async ({ render, page }) => {
    await render(
      ({ silence }) =>
        html`<slab-media-controls>
          <video src=${silence(65)}></video>
        </slab-media-controls>`,
      { silence },
    );

    await page.locator('video').evaluate((video: HTMLVideoElement) => {
      video.addTextTrack('subtitles', 'English', 'en');
    });

    await expect(page.locator('[part~="duration"]')).toHaveText('01:05');

    await expect(page.locator('slab-media-controls')).toMatchAriaSnapshot(`
      - group "Media controls":
        - button "Play"
        - slider "Seek": "0"
        - time: 00:00
        - text: /
        - time: 01:05
        - button "Mute"
        - slider "Volume": "1"
        - button "Captions" [pressed=false]
        - button "Full screen"
    `);

    await expect(page.getByRole('slider', { name: 'Seek' })).toHaveAttribute(
      'aria-valuetext',
      '0 seconds of 1 minute, 5 seconds',
    );

    await expect(page.getByRole('slider', { name: 'Volume' })).toHaveAttribute(
      'aria-valuetext',
      '100%',
    );

    await expect(page.locator('[part~="current-time"]')).toHaveAttribute(
      'datetime',
      'PT0S',
    );

    await expect(page.locator('[part~="duration"]')).toHaveAttribute(
      'datetime',
      'PT65S',
    );
  },
);

test(
  'says what the seek slider is at as a time of the duration',
  { tag: '@accessibility' },
  async ({ render, page }) => {
    await render(
      ({ silence }) =>
        html`<slab-media-controls>
          <audio src=${silence(125)}></audio>
        </slab-media-controls>`,
      { silence },
    );

    await expect(page.locator('[part~="duration"]')).toHaveText('02:05');

    await page.locator('audio').evaluate((audio: HTMLAudioElement) => {
      audio.currentTime = 60;
    });

    await expect(page.getByRole('slider', { name: 'Seek' })).toHaveAttribute(
      'aria-valuetext',
      '1 minute of 2 minutes, 5 seconds',
    );
  },
);

test(
  'has no full screen button for audio, nor captions button without captions',
  { tag: '@accessibility' },
  async ({ render, page }) => {
    await render(
      ({ silence }) =>
        html`<slab-media-controls>
          <audio src=${silence(5)}></audio>
        </slab-media-controls>`,
      { silence },
    );

    await page.locator('audio').evaluate((audio: HTMLAudioElement) => {
      // Not captions, so no button.
      audio.addTextTrack('metadata');
    });

    await expect(page.locator('slab-media-controls')).toMatchAriaSnapshot(`
      - group "Media controls":
        - button "Play"
        - slider "Seek"
        - time
        - text: /
        - time
        - button "Mute"
        - slider "Volume"
    `);
  },
);

test(
  'disables its controls without media',
  { tag: '@accessibility' },
  async ({ render, page }) => {
    await render(() => html`<slab-media-controls></slab-media-controls>`);

    await expect(page.getByRole('button', { name: 'Play' })).toBeDisabled();
    await expect(page.getByRole('slider', { name: 'Seek' })).toBeDisabled();
    await expect(page.getByRole('button', { name: 'Mute' })).toBeDisabled();
    await expect(page.getByRole('slider', { name: 'Volume' })).toBeDisabled();

    await expect(page.getByRole('slider', { name: 'Seek' })).toHaveAttribute(
      'aria-valuetext',
      '0 seconds',
    );
  },
);

test(
  'names its controls with its label attributes',
  { tag: '@accessibility' },
  async ({ render, page }) => {
    await render(
      ({ silence }) =>
        html`<slab-media-controls
          captions-label="Sous-titres"
          exit-fullscreen-label="Quitter le plein écran"
          fullscreen-label="Plein écran"
          label="Lecteur"
          mute-label="Couper le son"
          pause-label="Pause"
          play-label="Lire"
          seek-label="Position"
          unmute-label="Rétablir le son"
          volume-label="Volume"
        >
          <video muted src=${silence(5)}></video>
        </slab-media-controls>`,
      { silence },
    );

    await page.locator('video').evaluate((video: HTMLVideoElement) => {
      video.addTextTrack('captions');
    });

    await expect(page.locator('slab-media-controls')).toMatchAriaSnapshot(`
      - group "Lecteur":
        - button "Lire"
        - slider "Position"
        - time
        - text: /
        - time
        - button "Rétablir le son"
        - slider "Volume"
        - button "Sous-titres"
        - button "Plein écran"
    `);
  },
);

test(
  'keeps its buttons named by their labels when icons are slotted',
  { tag: '@accessibility' },
  async ({ render, page }) => {
    await render(
      ({ silence }) =>
        html`<slab-media-controls>
          <video src=${silence(5)}></video>
          <svg aria-hidden="true" slot="play-icon"></svg>
          <svg aria-hidden="true" slot="mute-icon"></svg>
          <svg aria-hidden="true" slot="captions-icon"></svg>
          <svg aria-hidden="true" slot="fullscreen-icon"></svg>
        </slab-media-controls>`,
      { silence },
    );

    await page.locator('video').evaluate((video: HTMLVideoElement) => {
      video.addTextTrack('captions');
    });

    for (const name of ['Play', 'Mute', 'Captions', 'Full screen']) {
      await expect(page.getByRole('button', { name })).toBeVisible();
    }

    await expect(page.locator('svg[slot="play-icon"]')).toBeVisible();
  },
);

test(
  'formats times in the language of its nearest `lang`',
  { tag: '@accessibility' },
  async ({ render, page }) => {
    await render(
      ({ silence }) =>
        html`<div lang="de">
          <slab-media-controls>
            <audio src=${silence(65)}></audio>
          </slab-media-controls>
        </div>`,
      { silence },
    );

    await expect(page.locator('[part~="duration"]')).toHaveText('01:05');

    await expect(page.getByRole('slider', { name: 'Seek' })).toHaveAttribute(
      'aria-valuetext',
      /^0 Sekunden of 1 Minute.+5 Sekunden$/,
    );

    await expect(page.getByRole('slider', { name: 'Volume' })).toHaveAttribute(
      'aria-valuetext',
      /^100\s%$/,
    );
  },
);

test(
  'has no volume slider where the browser does not let a page set the volume',
  { tag: '@accessibility' },
  async ({ render, page }) => {
    await render(
      ({ silence }) => {
        // As on iPhone and iPad, whose media keep a volume of 1.
        Object.defineProperty(HTMLMediaElement.prototype, 'volume', {
          configurable: true,
          get: () => 1,
          set: () => undefined,
        });

        return html`<slab-media-controls>
          <audio src=${silence(5)}></audio>
        </slab-media-controls>`;
      },
      { silence },
    );

    await expect(page.getByRole('button', { name: 'Mute' })).toBeVisible();
    await expect(page.getByRole('slider', { name: 'Volume' })).toBeHidden();
  },
);
