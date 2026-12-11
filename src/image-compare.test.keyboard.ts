import { html } from 'lit';
import { expect, test } from './playwright/test.js';

test(
  'moves its divider via ArrowLeft and ArrowRight by `step`',
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-image-compare step="10">
          <div slot="before">Before</div>
          <div slot="after">After</div>
        </slab-image-compare>`,
    );

    const host = page.locator('slab-image-compare');
    const slider = page.getByRole('slider');

    await slider.focus();

    await expect(host).toDispatchEvents(
      () => page.keyboard.press('ArrowRight'),
      [
        { type: 'input', bubbles: true, cancelable: false, composed: true },
        { type: 'change', bubbles: true, cancelable: false, composed: true },
      ],
    );

    await expect(host).toHaveJSProperty('value', 60);
    await expect(slider).toHaveValue('60');
    await expect(slider).toHaveAttribute('aria-valuetext', '60%');

    await page.keyboard.press('ArrowLeft');
    await page.keyboard.press('ArrowLeft');

    await expect(host).toHaveJSProperty('value', 40);

    // Up and Down move a divider that moves up and down, not this one.
    await expect(host).not.toDispatchEvents(async () => {
      await page.keyboard.press('ArrowUp');
      await page.keyboard.press('ArrowDown');
    }, [{ type: 'input' }, { type: 'change' }]);

    await expect(host).toHaveJSProperty('value', 40);
  },
);

test(
  'moves its divider via ArrowUp and ArrowDown when `orientation` is "horizontal"',
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-image-compare orientation="horizontal">
          <div slot="before">Before</div>
          <div slot="after">After</div>
        </slab-image-compare>`,
    );

    const host = page.locator('slab-image-compare');

    await page.getByRole('slider').focus();
    await page.keyboard.press('ArrowDown');

    await expect(host).toHaveJSProperty('value', 55);

    await page.keyboard.press('ArrowUp');
    await page.keyboard.press('ArrowUp');

    await expect(host).toHaveJSProperty('value', 45);

    await page.keyboard.press('ArrowLeft');
    await page.keyboard.press('ArrowRight');

    await expect(host).toHaveJSProperty('value', 45);
  },
);

test(
  'moves its divider the way the arrow points when right-to-left',
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-image-compare dir="rtl">
          <div slot="before">Before</div>
          <div slot="after">After</div>
        </slab-image-compare>`,
    );

    // `value` runs from the right, so Left makes it bigger.
    await page.getByRole('slider').focus();
    await page.keyboard.press('ArrowLeft');

    await expect(page.locator('slab-image-compare')).toHaveJSProperty(
      'value',
      55,
    );
  },
);

test(
  'moves its divider to either edge via Home and End, and no further',
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-image-compare>
          <div slot="before">Before</div>
          <div slot="after">After</div>
        </slab-image-compare>`,
    );

    const host = page.locator('slab-image-compare');

    await page.getByRole('slider').focus();
    await page.keyboard.press('End');

    await expect(host).toHaveJSProperty('value', 100);

    await expect(host).not.toDispatchEvents(
      () => page.keyboard.press('ArrowRight'),
      [{ type: 'input' }, { type: 'change' }],
    );

    await page.keyboard.press('Home');

    await expect(host).toHaveJSProperty('value', 0);

    await expect(host).not.toDispatchEvents(
      () => page.keyboard.press('ArrowLeft'),
      [{ type: 'input' }, { type: 'change' }],
    );

    await expect(host).toHaveJSProperty('value', 0);
  },
);

test('ignores other keys', { tag: '@keyboard' }, async ({ render, page }) => {
  await render(
    () =>
      html`<slab-image-compare>
        <div slot="before">Before</div>
        <div slot="after">After</div>
      </slab-image-compare>`,
  );

  await page.getByRole('slider').focus();
  await page.keyboard.press('a');

  await expect(page.locator('slab-image-compare')).toHaveJSProperty(
    'value',
    50,
  );
});

test(
  'does not move its divider via Page Up and Page Down',
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-image-compare>
          <div slot="before">Before</div>
          <div slot="after">After</div>
        </slab-image-compare>`,
    );

    const host = page.locator('slab-image-compare');

    await page.getByRole('slider').focus();

    await expect(host).not.toDispatchEvents(async () => {
      await page.keyboard.press('PageUp');
      await page.keyboard.press('PageDown');
    }, [{ type: 'input' }, { type: 'change' }]);

    await expect(host).toHaveJSProperty('value', 50);
  },
);

test(
  'cannot be moved when disabled',
  { tag: '@keyboard' },
  async ({ callMethod, render, page }) => {
    await render(
      () =>
        html`<slab-image-compare disabled>
          <div slot="before">Before</div>
          <div slot="after">After</div>
        </slab-image-compare>`,
    );

    const host = page.locator('slab-image-compare');

    // Its input is disabled, so it's neither tabbed to nor focused.
    await page.keyboard.press('Tab');
    await expect(page.getByRole('slider')).not.toBeFocused();

    await callMethod(host, 'focus');
    await page.keyboard.press('ArrowRight');

    await expect(host).toHaveJSProperty('value', 50);
  },
);

test(
  'marks its handle while its input has visible focus',
  { tag: '@keyboard' },
  async ({ browserName, render, page }) => {
    await render(
      () =>
        html`<button type="button">Before</button>
          <slab-image-compare>
            <div slot="before">Before</div>
            <div slot="after">After</div>
          </slab-image-compare>`,
    );

    const handle = page.locator('[part~="handle"]');
    const tab = browserName === 'webkit' ? 'Alt+Tab' : 'Tab';

    await page.getByRole('button').focus();
    await page.keyboard.press(tab);

    await expect(handle).toHaveAttribute('part', 'handle focus-visible');

    await page.keyboard.press(`Shift+${tab}`);

    await expect(handle).toHaveAttribute('part', 'handle');
  },
);
