import { html } from 'lit';
import { expect, test } from './playwright/test.js';

test(
  'goes through every link and button via Tab',
  { tag: '@keyboard' },
  async ({ browserName, render, page }) => {
    // WebKit's Tab skips links, as Safari's does by default. Option-Tab
    // doesn't.

    await render(
      () =>
        html`<slab-navigation-tree label="Docs">
          <slab-navigation-tree-item href="#"
            >Introduction</slab-navigation-tree-item
          >

          <slab-navigation-tree-item href="#">
            Components
            <slab-navigation-tree-item href="#"
              >Button</slab-navigation-tree-item
            >
          </slab-navigation-tree-item>

          <slab-navigation-tree-item href="#"
            >Releases</slab-navigation-tree-item
          >
        </slab-navigation-tree>`,
    );

    const button = page.getByRole('button', { name: 'Components' });

    await page.keyboard.press(browserName === 'webkit' ? 'Alt+Tab' : 'Tab');

    await expect(
      page.getByRole('link', { name: 'Introduction' }),
    ).toBeFocused();

    await page.keyboard.press(browserName === 'webkit' ? 'Alt+Tab' : 'Tab');
    await expect(page.getByRole('link', { name: 'Components' })).toBeFocused();

    await page.keyboard.press(browserName === 'webkit' ? 'Alt+Tab' : 'Tab');
    await expect(button).toBeFocused();

    await test.step('past a collapsed item', async () => {
      await page.keyboard.press(browserName === 'webkit' ? 'Alt+Tab' : 'Tab');
      await expect(page.getByRole('link', { name: 'Releases' })).toBeFocused();
    });

    await test.step('through an expanded one', async () => {
      await page.keyboard.press(
        browserName === 'webkit' ? 'Alt+Shift+Tab' : 'Shift+Tab',
      );

      await page.keyboard.press('Enter');
      await expect(button).toHaveAttribute('aria-expanded', 'true');

      await page.keyboard.press(browserName === 'webkit' ? 'Alt+Tab' : 'Tab');
      await expect(page.getByRole('link', { name: 'Button' })).toBeFocused();
    });
  },
);

test(
  'expands and collapses an item via Enter and Space on its button',
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-navigation-tree label="Docs">
          <slab-navigation-tree-item>
            Guides
            <slab-navigation-tree-item href="#"
              >Forms</slab-navigation-tree-item
            >
          </slab-navigation-tree-item>
        </slab-navigation-tree>`,
    );

    const host = page.locator('slab-navigation-tree-item').first();
    const button = page.getByRole('button', { name: 'Guides' });

    await button.focus();

    await expect(host).toDispatchEvents(
      () => page.keyboard.press('Enter'),
      [{ type: 'toggle', bubbles: true, cancelable: false, composed: true }],
    );

    await expect(page.getByRole('link', { name: 'Forms' })).toBeVisible();

    await page.keyboard.press(' ');

    await expect(host).toHaveJSProperty('expanded', false);
    await expect(page.getByRole('link', { name: 'Forms' })).toBeHidden();
  },
);

test(
  'moves through the rows that can be seen via Up and Down',
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-navigation-tree label="Docs">
          <slab-navigation-tree-item href="#"
            >Introduction</slab-navigation-tree-item
          >

          <slab-navigation-tree-item href="#" expanded>
            Components
            <slab-navigation-tree-item href="#"
              >Button</slab-navigation-tree-item
            >
          </slab-navigation-tree-item>

          <slab-navigation-tree-item>Coming soon</slab-navigation-tree-item>

          <slab-navigation-tree-item>
            Guides
            <slab-navigation-tree-item href="#"
              >Forms</slab-navigation-tree-item
            >
          </slab-navigation-tree-item>
        </slab-navigation-tree>`,
    );

    await page.getByRole('link', { name: 'Introduction' }).focus();

    await page.keyboard.press('ArrowDown');
    await expect(page.getByRole('link', { name: 'Components' })).toBeFocused();

    await page.keyboard.press('ArrowDown');
    await expect(page.getByRole('link', { name: 'Button' })).toBeFocused();

    await test.step('past a label, to a button, and past its hidden children', async () => {
      await page.keyboard.press('ArrowDown');
      await expect(page.getByRole('button', { name: 'Guides' })).toBeFocused();

      await page.keyboard.press('ArrowDown');
      await expect(page.getByRole('button', { name: 'Guides' })).toBeFocused();
    });

    await test.step('and back up', async () => {
      await page.keyboard.press('ArrowUp');
      await expect(page.getByRole('link', { name: 'Button' })).toBeFocused();
    });

    await test.step('from the button beside a link', async () => {
      await page.getByRole('button', { name: 'Components' }).focus();
      await page.keyboard.press('ArrowUp');

      await expect(
        page.getByRole('link', { name: 'Introduction' }),
      ).toBeFocused();
    });
  },
);

test(
  'moves to the first and last row via Home and End',
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-navigation-tree label="Docs">
          <slab-navigation-tree-item href="#"
            >Introduction</slab-navigation-tree-item
          >

          <slab-navigation-tree-item href="#" expanded>
            Components
            <slab-navigation-tree-item href="#"
              >Button</slab-navigation-tree-item
            >
          </slab-navigation-tree-item>
        </slab-navigation-tree>`,
    );

    await page.getByRole('link', { name: 'Components' }).focus();

    await page.keyboard.press('End');
    await expect(page.getByRole('link', { name: 'Button' })).toBeFocused();

    await page.keyboard.press('Home');

    await expect(
      page.getByRole('link', { name: 'Introduction' }),
    ).toBeFocused();
  },
);

test(
  'expands, then moves to the first child, via Right',
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-navigation-tree label="Docs">
          <slab-navigation-tree-item href="#">
            Components
            <slab-navigation-tree-item href="#"
              >Button</slab-navigation-tree-item
            >
          </slab-navigation-tree-item>
        </slab-navigation-tree>`,
    );

    const host = page.locator('slab-navigation-tree-item').first();

    await page.getByRole('link', { name: 'Components' }).focus();

    await expect(host).toDispatchEvents(
      () => page.keyboard.press('ArrowRight'),
      [{ type: 'toggle', bubbles: true, cancelable: false, composed: true }],
    );

    await expect(host).toHaveJSProperty('expanded', true);
    await expect(page.getByRole('link', { name: 'Components' })).toBeFocused();

    await page.keyboard.press('ArrowRight');
    await expect(page.getByRole('link', { name: 'Button' })).toBeFocused();

    await test.step('and does nothing on one without children', async () => {
      await page.keyboard.press('ArrowRight');
      await expect(page.getByRole('link', { name: 'Button' })).toBeFocused();
    });
  },
);

test(
  'collapses, then moves to the parent, via Left',
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-navigation-tree label="Docs">
          <slab-navigation-tree-item href="#" expanded>
            Components
            <slab-navigation-tree-item href="#"
              >Button</slab-navigation-tree-item
            >
          </slab-navigation-tree-item>
        </slab-navigation-tree>`,
    );

    const host = page.locator('slab-navigation-tree-item').first();

    await page.getByRole('link', { name: 'Button' }).focus();

    await page.keyboard.press('ArrowLeft');
    await expect(page.getByRole('link', { name: 'Components' })).toBeFocused();

    await page.keyboard.press('ArrowLeft');
    await expect(host).toHaveJSProperty('expanded', false);
    await expect(page.getByRole('link', { name: 'Components' })).toBeFocused();

    await test.step('and does nothing on a collapsed top-level one', async () => {
      await page.keyboard.press('ArrowLeft');
      await expect(host).toHaveJSProperty('expanded', false);

      await expect(
        page.getByRole('link', { name: 'Components' }),
      ).toBeFocused();
    });
  },
);

test(
  'swaps Left and Right when text runs right to left',
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-navigation-tree dir="rtl" label="Docs">
          <slab-navigation-tree-item href="#">
            Components
            <slab-navigation-tree-item href="#"
              >Button</slab-navigation-tree-item
            >
          </slab-navigation-tree-item>
        </slab-navigation-tree>`,
    );

    const host = page.locator('slab-navigation-tree-item').first();

    await page.getByRole('link', { name: 'Components' }).focus();

    await page.keyboard.press('ArrowLeft');
    await expect(host).toHaveJSProperty('expanded', true);

    await page.keyboard.press('ArrowRight');
    await expect(host).toHaveJSProperty('expanded', false);
  },
);

test(
  'leaves keys with modifiers, other keys, and handled keys alone',
  { tag: '@keyboard' },
  async ({ addEventListener, render, page }) => {
    await render(
      () =>
        html`<slab-navigation-tree label="Docs">
          <slab-navigation-tree-item href="#"
            >Introduction</slab-navigation-tree-item
          >
          <slab-navigation-tree-item href="#"
            >Releases</slab-navigation-tree-item
          >
        </slab-navigation-tree>`,
    );

    const introduction = page.getByRole('link', { name: 'Introduction' });

    await introduction.focus();

    for (const key of [
      'Alt+ArrowDown',
      'Control+ArrowDown',
      'Meta+ArrowDown',
      'Shift+ArrowDown',
      'a',
    ]) {
      await page.keyboard.press(key);
      await expect(introduction).toBeFocused();
    }

    await addEventListener(
      page.locator('slab-navigation-tree-item').first(),
      'keydown',
      { preventDefault: true },
    );

    await page.keyboard.press('ArrowDown');
    await expect(introduction).toBeFocused();
  },
);

test(
  "leaves keys from what isn't an item's link or button alone",
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-navigation-tree label="Docs">
          <a href="#">Home</a>

          <slab-navigation-tree-item>
            Beta
            <button type="button">Info</button>
          </slab-navigation-tree-item>

          <slab-navigation-tree-item href="#"
            >Releases</slab-navigation-tree-item
          >
        </slab-navigation-tree>`,
    );

    const home = page.getByRole('link', { name: 'Home' });
    const info = page.getByRole('button', { name: 'Info' });

    await home.focus();
    await page.keyboard.press('ArrowDown');
    await expect(home).toBeFocused();

    await info.focus();
    await page.keyboard.press('ArrowDown');
    await expect(info).toBeFocused();
  },
);
