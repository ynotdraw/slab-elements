import { html } from 'lit';
import { expect, test } from './playwright/test.js';
import type Timer from './timer.js';

test('defines itself', { tag: '@miscellaneous' }, async ({ render, page }) => {
  await render(() => html`<slab-timer></slab-timer>`);

  await expect(page.locator('slab-timer')).toBeInTheCustomElementRegistry(
    'slab-timer',
  );
});

test(
  'starts paused at 0 in a `<time>`',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(() => html`<slab-timer lang="en-US"></slab-timer>`);

    const host = page.locator('slab-timer');
    const time = host.getByRole('timer');

    await expect(time).toHaveText('00:00');
    await expect(time).toHaveJSProperty('tagName', 'TIME');
    await expect(time).toHaveAttribute('datetime', 'PT0S');
    await expect(time).toHaveAttribute('part', 'time');
    await expect(host).toHaveJSProperty('paused', true);
    await expect(host).toHaveJSProperty('ended', false);
    await expect(host).toHaveJSProperty('currentTime', 0);

    await expect(
      host.evaluate((element) => element.matches(':state(paused)')),
    ).resolves.toBe(true);

    await expect(
      host.evaluate((element) => element.matches(':state(playing)')),
    ).resolves.toBe(false);

    await expect(
      host.evaluate((element) => element.matches(':state(ended)')),
    ).resolves.toBe(false);
  },
);

test(
  'counts up while it plays',
  { tag: '@miscellaneous' },
  async ({ callMethod, render, page, setProperty }) => {
    await page.clock.install({ time: 0 });
    await render(() => html`<slab-timer lang="en-US"></slab-timer>`);
    await page.clock.pauseAt(60_000);

    const host = page.locator('slab-timer');
    const time = host.getByRole('timer');

    await callMethod(host, 'play');

    await expect(host).toHaveJSProperty('paused', false);

    await expect(
      host.evaluate((element) => element.matches(':state(playing)')),
    ).resolves.toBe(true);

    await expect(
      host.evaluate((element) => element.matches(':state(paused)')),
    ).resolves.toBe(false);

    await page.clock.runFor(999);
    await expect(time).toHaveText('00:00');

    await page.clock.runFor(2);
    await expect(time).toHaveText('00:01');

    await page.clock.runFor(64_000);
    await expect(time).toHaveText('01:05');
    await expect(time).toHaveAttribute('datetime', 'PT1M5S');

    // Skipped ahead, rather than run for an hour of ticks.
    await setProperty(host, 'currentTime', 3660);
    await page.clock.runFor(5001);
    await expect(time).toHaveText('1:01:05');
    await expect(time).toHaveAttribute('datetime', 'PT1H1M5S');

    await expect(
      host.evaluate<number, void, Timer>((element) => element.currentTime),
    ).resolves.toBeCloseTo(3665.001, 3);
  },
);

test(
  'stops counting while it’s paused',
  { tag: '@miscellaneous' },
  async ({ callMethod, render, page }) => {
    await page.clock.install({ time: 0 });
    await render(() => html`<slab-timer lang="en-US"></slab-timer>`);
    await page.clock.pauseAt(60_000);

    const host = page.locator('slab-timer');
    const time = host.getByRole('timer');

    await callMethod(host, 'play');
    await page.clock.runFor(2500);
    await callMethod(host, 'pause');

    await expect(host).toHaveJSProperty('paused', true);
    await expect(host).toHaveJSProperty('currentTime', 2.5);

    await expect(
      host.evaluate((element) => element.matches(':state(paused)')),
    ).resolves.toBe(true);

    await page.clock.runFor(10_000);
    await expect(time).toHaveText('00:02');
    await expect(host).toHaveJSProperty('currentTime', 2.5);

    // It picks up where it left off, half a second into its third.
    await callMethod(host, 'play');
    await page.clock.runFor(499);
    await expect(time).toHaveText('00:02');
    await page.clock.runFor(2);
    await expect(time).toHaveText('00:03');
  },
);

test(
  'dispatches "play" and "pause"',
  { tag: '@miscellaneous' },
  async ({ callMethod, render, page }) => {
    await render(() => html`<slab-timer></slab-timer>`);

    const host = page.locator('slab-timer');

    await expect(host).toDispatchEvents(
      () => callMethod(host, 'play'),
      [
        {
          type: 'play',
          bubbles: true,
          cancelable: false,
          composed: true,
        },
      ],
    );

    await expect(host).not.toDispatchEvents(
      () => callMethod(host, 'play'),
      [{ type: 'play' }],
    );

    await expect(host).toDispatchEvents(
      () => callMethod(host, 'pause'),
      [
        {
          type: 'pause',
          bubbles: true,
          cancelable: false,
          composed: true,
        },
      ],
    );

    await expect(host).not.toDispatchEvents(
      () => callMethod(host, 'pause'),
      [{ type: 'pause' }],
    );
  },
);

test(
  'dispatches "timeupdate" as its time changes',
  { tag: '@miscellaneous' },
  async ({ callMethod, render, page }) => {
    await page.clock.install({ time: 0 });
    await render(() => html`<slab-timer></slab-timer>`);
    await page.clock.pauseAt(60_000);

    const host = page.locator('slab-timer');

    await callMethod(host, 'play');

    await expect(host).toDispatchEvents(
      () => page.clock.runFor(2001),
      [
        {
          type: 'timeupdate',
          bubbles: true,
          cancelable: false,
          composed: true,
        },
        {
          type: 'timeupdate',
          bubbles: true,
          cancelable: false,
          composed: true,
        },
      ],
    );
  },
);

test(
  'stops at the end of its `duration`',
  { tag: '@miscellaneous' },
  async ({ callMethod, render, page }) => {
    await page.clock.install({ time: 0 });

    await render(
      () => html`<slab-timer duration="3" lang="en-US"></slab-timer>`,
    );

    await page.clock.pauseAt(60_000);

    const host = page.locator('slab-timer');
    const time = host.getByRole('timer');

    await callMethod(host, 'play');
    await page.clock.runFor(2001);

    await expect(host).toDispatchEvents(
      () => page.clock.runFor(1000),
      [
        {
          type: 'timeupdate',
          bubbles: true,
          cancelable: false,
          composed: true,
        },
        { type: 'pause', bubbles: true, cancelable: false, composed: true },
        { type: 'ended', bubbles: true, cancelable: false, composed: true },
      ],
    );

    await expect(time).toHaveText('00:03');
    await expect(host).toHaveJSProperty('currentTime', 3);
    await expect(host).toHaveJSProperty('ended', true);
    await expect(host).toHaveJSProperty('paused', true);

    await expect(
      host.evaluate((element) => element.matches(':state(ended)')),
    ).resolves.toBe(true);

    await expect(
      host.evaluate((element) => element.matches(':state(paused)')),
    ).resolves.toBe(true);

    await page.clock.runFor(5000);
    await expect(time).toHaveText('00:03');
  },
);

test(
  'starts again from 0 when played after it ends',
  { tag: '@miscellaneous' },
  async ({ callMethod, render, page }) => {
    await page.clock.install({ time: 0 });

    await render(
      () => html`<slab-timer duration="2" lang="en-US"></slab-timer>`,
    );

    await page.clock.pauseAt(60_000);

    const host = page.locator('slab-timer');
    const time = host.getByRole('timer');

    await callMethod(host, 'play');
    await page.clock.runFor(3000);
    await expect(host).toHaveJSProperty('ended', true);

    await callMethod(host, 'play');

    await expect(time).toHaveText('00:00');
    await expect(host).toHaveJSProperty('ended', false);

    await expect(
      host.evaluate((element) => element.matches(':state(ended)')),
    ).resolves.toBe(false);

    await page.clock.runFor(1001);
    await expect(time).toHaveText('00:01');
  },
);

test(
  'shows the time that’s left with `countdown`',
  { tag: '@miscellaneous' },
  async ({ callMethod, render, page }) => {
    await page.clock.install({ time: 0 });

    await render(
      () =>
        html`<slab-timer countdown duration="90" lang="en-US"></slab-timer>`,
    );

    await page.clock.pauseAt(60_000);

    const host = page.locator('slab-timer');
    const time = host.getByRole('timer');

    await expect(time).toHaveText('01:30');
    await expect(time).toHaveAttribute('datetime', 'PT1M30S');

    await callMethod(host, 'play');

    // Rounded up, so it shows 1:30 for its first second.
    await page.clock.runFor(500);
    await expect(time).toHaveText('01:30');

    await page.clock.runFor(501);
    await expect(time).toHaveText('01:29');

    await page.clock.runFor(88_000);
    await expect(time).toHaveText('00:01');

    await page.clock.runFor(1000);
    await expect(time).toHaveText('00:00');
    await expect(host).toHaveJSProperty('ended', true);
  },
);

test(
  'counts up with `countdown` and no `duration`',
  { tag: '@miscellaneous' },
  async ({ callMethod, render, page }) => {
    await page.clock.install({ time: 0 });
    await render(() => html`<slab-timer countdown lang="en-US"></slab-timer>`);
    await page.clock.pauseAt(60_000);

    const host = page.locator('slab-timer');

    await callMethod(host, 'play');
    await page.clock.runFor(2001);

    await expect(host.getByRole('timer')).toHaveText('00:02');
  },
);

test(
  'skips to its `currentTime`',
  { tag: '@miscellaneous' },
  async ({ callMethod, render, page, setProperty }) => {
    await page.clock.install({ time: 0 });

    await render(
      () => html`<slab-timer duration="60" lang="en-US"></slab-timer>`,
    );

    await page.clock.pauseAt(60_000);

    const host = page.locator('slab-timer');
    const time = host.getByRole('timer');

    await setProperty(host, 'currentTime', 30);
    await expect(time).toHaveText('00:30');

    await callMethod(host, 'play');
    await page.clock.runFor(5001);
    await expect(time).toHaveText('00:35');

    // While it plays, it carries on from there.
    await setProperty(host, 'currentTime', 0);
    await expect(time).toHaveText('00:00');
    await expect(host).toHaveJSProperty('paused', false);
    await page.clock.runFor(1001);
    await expect(time).toHaveText('00:01');

    await setProperty(host, 'currentTime', -5);
    await expect(host).toHaveJSProperty('currentTime', 0);

    await setProperty(host, 'currentTime', 100);
    await expect(host).toHaveJSProperty('currentTime', 60);
    await expect(host).toHaveJSProperty('ended', true);

    await expect(
      host.evaluate((element) => element.matches(':state(ended)')),
    ).resolves.toBe(true);

    // It ends, as it would have had it played there.
    await expect(host).toDispatchEvents(
      () => page.clock.runFor(10),
      [{ type: 'ended', bubbles: true, cancelable: false, composed: true }],
    );

    await expect(host).toHaveJSProperty('paused', true);
  },
);

test(
  'throws when `currentTime` isn’t finite',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(() => html`<slab-timer></slab-timer>`);

    await expect(
      page.locator('slab-timer').evaluate<void, void, Timer>((element) => {
        element.currentTime = NaN;
      }),
    ).rejects.toThrow('non-finite');
  },
);

test(
  'ends when its `duration` is lowered below its time',
  { tag: '@miscellaneous' },
  async ({ callMethod, render, page, setAttribute }) => {
    await page.clock.install({ time: 0 });
    await render(() => html`<slab-timer lang="en-US"></slab-timer>`);
    await page.clock.pauseAt(60_000);

    const host = page.locator('slab-timer');
    const time = host.getByRole('timer');

    await callMethod(host, 'play');
    await page.clock.runFor(10_000);

    await expect(host).toDispatchEvents(async () => {
      await setAttribute(host, 'duration', '5');
      await page.clock.runFor(10);
    }, [{ type: 'ended', bubbles: true, cancelable: false, composed: true }]);

    await expect(time).toHaveText('00:05');
    await expect(host).toHaveJSProperty('currentTime', 5);
  },
);

test(
  'keeps its time within a lowered `duration` while paused',
  { tag: '@miscellaneous' },
  async ({ render, page, removeAttribute, setAttribute, setProperty }) => {
    await render(() => html`<slab-timer lang="en-US"></slab-timer>`);

    const host = page.locator('slab-timer');
    const time = host.getByRole('timer');

    await setProperty(host, 'currentTime', 20);
    await setAttribute(host, 'duration', '5');

    await expect(time).toHaveText('00:05');
    await expect(host).toHaveJSProperty('ended', true);

    await expect(
      host.evaluate((element) => element.matches(':state(ended)')),
    ).resolves.toBe(true);

    await removeAttribute(host, 'duration');

    await expect(time).toHaveText('00:05');
    await expect(host).toHaveJSProperty('ended', false);

    await expect(
      host.evaluate((element) => element.matches(':state(ended)')),
    ).resolves.toBe(false);
  },
);

test(
  'counts up for as long as it plays when its `duration` isn’t a number',
  { tag: '@miscellaneous' },
  async ({ callMethod, render, page, setAttribute }) => {
    await page.clock.install({ time: 0 });
    await render(() => html`<slab-timer lang="en-US"></slab-timer>`);
    await page.clock.pauseAt(60_000);

    const host = page.locator('slab-timer');

    await setAttribute(host, 'duration', 'soon');
    await callMethod(host, 'play');
    await page.clock.runFor(3001);

    await expect(host.getByRole('timer')).toHaveText('00:03');
    await expect(host).toHaveJSProperty('ended', false);
  },
);

test(
  'ends at once with a negative `duration`',
  { tag: '@miscellaneous' },
  async ({ callMethod, render, page, setAttribute }) => {
    await render(() => html`<slab-timer lang="en-US"></slab-timer>`);

    const host = page.locator('slab-timer');

    await setAttribute(host, 'duration', '-1');

    await expect(host).toHaveJSProperty('ended', true);

    await expect(host).toDispatchEvents(
      () => callMethod(host, 'play'),
      [{ type: 'play' }, { type: 'pause' }, { type: 'ended' }],
    );

    await expect(host.getByRole('timer')).toHaveText('00:00');
  },
);

test(
  'plays as soon as it’s on the page with `autoplay`',
  { tag: '@miscellaneous' },
  async ({ callMethod, render, page }) => {
    await page.clock.install({ time: 0 });
    await render(() => html`<slab-timer autoplay lang="en-US"></slab-timer>`);
    await page.clock.pauseAt(60_000);

    const host = page.locator('slab-timer');

    await expect(host).toHaveJSProperty('paused', false);

    await expect(
      host.evaluate((element) => element.matches(':state(playing)')),
    ).resolves.toBe(true);

    // Only the first time, as a native `<video>`'s `autoplay` does.
    await callMethod(host, 'pause');

    await host.evaluate((element) => {
      const parent = element.parentElement;
      element.remove();
      parent?.append(element);
    });

    await expect(host).toHaveJSProperty('paused', true);
  },
);

test(
  'keeps time while it’s off the page',
  { tag: '@miscellaneous' },
  async ({ callMethod, render, page }) => {
    await page.clock.install({ time: 0 });
    await render(() => html`<slab-timer lang="en-US"></slab-timer>`);
    await page.clock.pauseAt(60_000);

    const host = page.locator('slab-timer');

    await callMethod(host, 'play');

    const timer = await host.evaluateHandle((element) => {
      const updates: string[] = [];

      element.addEventListener('timeupdate', () => {
        updates.push('timeupdate');
      });

      const parent = element.parentElement;
      element.remove();

      return { element, parent, updates };
    });

    await page.clock.runFor(4001);

    // Off the page, it doesn't render or dispatch "timeupdate".
    await expect(timer.evaluate(({ updates }) => updates.length)).resolves.toBe(
      0,
    );

    await timer.evaluate(({ element, parent }) => {
      parent?.append(element);
    });

    await expect(host.getByRole('timer')).toHaveText('00:04');
    await expect(host).toHaveJSProperty('paused', false);

    await page.clock.runFor(1000);
    await expect(host.getByRole('timer')).toHaveText('00:05');
  },
);

test(
  'formats with `format-options`',
  { tag: '@miscellaneous' },
  async ({ render, page, setProperty }) => {
    await render(
      () =>
        html`<slab-timer
          lang="en-US"
          .formatOptions=${{ style: 'long' } as const}
        ></slab-timer>`,
    );

    const host = page.locator('slab-timer');
    const time = host.getByRole('timer');

    // Every unit is 0, which "long" would leave out.
    await expect(time).toHaveText('0 seconds');

    await setProperty(host, 'currentTime', 65);
    await expect(time).toHaveText('1 minute, 5 seconds');
  },
);

test(
  'formats in the language of the nearest `lang`',
  { tag: '@miscellaneous' },
  async ({ render, page, setProperty }) => {
    await render(
      () =>
        html`<div lang="ar-EG">
          <slab-timer .formatOptions=${{ style: 'long' } as const}></slab-timer>
        </div>`,
    );

    const host = page.locator('slab-timer');

    await setProperty(host, 'currentTime', 65);

    await expect(host.getByRole('timer')).toHaveText(
      await page.evaluate(() =>
        new Intl.DurationFormat('ar-EG', {
          style: 'long',
          hoursDisplay: 'auto',
        }).format({ hours: 0, minutes: 1, seconds: 5, milliseconds: 0 }),
      ),
    );
  },
);

test(
  'shows and renders fractions of a second with `fractionalDigits`',
  { tag: '@miscellaneous' },
  async ({ callMethod, render, page }) => {
    await page.clock.install({ time: 0 });

    await render(
      () =>
        html`<slab-timer
          lang="en-US"
          .formatOptions=${{ fractionalDigits: 2 } as const}
        ></slab-timer>`,
    );

    await page.clock.pauseAt(60_000);

    const host = page.locator('slab-timer');
    const time = host.getByRole('timer');

    await expect(time).toHaveText('00:00.00');

    await callMethod(host, 'play');
    await page.clock.runFor(1231);

    await expect(time).toHaveText('00:01.23');
    await expect(time).toHaveAttribute('datetime', 'PT1.23S');
  },
);

test(
  'renders no more than hundredths',
  { tag: '@miscellaneous' },
  async ({ callMethod, render, page }) => {
    await page.clock.install({ time: 0 });

    await render(
      () =>
        html`<slab-timer
          lang="en-US"
          .formatOptions=${{ fractionalDigits: 3 } as const}
        ></slab-timer>`,
    );

    await page.clock.pauseAt(60_000);

    const host = page.locator('slab-timer');

    await callMethod(host, 'play');
    await page.clock.runFor(1239);

    await expect(host.getByRole('timer')).toHaveText('00:01.230');
  },
);
