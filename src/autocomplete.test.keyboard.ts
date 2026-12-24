import { html } from 'lit';
import { expect, test } from './playwright/test.js';
import type Autocomplete from './autocomplete.js';

test(
  'filters its options when typed into, ignoring case, and makes the first match active',
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-autocomplete label="Label">
          <slab-option>Apple</slab-option>
          <slab-option>Banana</slab-option>
          <slab-option>Grape</slab-option>
        </slab-autocomplete>`,
    );

    const host = page.locator('slab-autocomplete');
    const options = page.locator('slab-option');

    await page.getByRole('combobox').focus();

    // Focus makes the first Option active, as a Listbox's does.
    await expect(host).toHaveJSProperty('activeOption.textContent', 'Apple');

    await page.keyboard.press('ArrowDown');
    await expect(host).toHaveJSProperty('activeOption.textContent', 'Banana');

    await expect(host).toDispatchEvents(
      () => page.keyboard.type('AP'),
      [
        { type: 'search', bubbles: true, cancelable: false, composed: true },
        { type: 'search', bubbles: true, cancelable: false, composed: true },
      ],
    );

    await expect(host).toHaveJSProperty('query', 'AP');
    await expect(options.nth(0)).toBeVisible();
    await expect(options.nth(1)).toBeHidden();
    await expect(options.nth(2)).toBeVisible();
    await expect(host).toHaveJSProperty('activeOption.textContent', 'Apple');

    await page.keyboard.press('ArrowDown');
    await expect(host).toHaveJSProperty('activeOption.textContent', 'Grape');

    // Any change to what's typed moves back to the first match.
    await page.keyboard.press('Backspace');
    await expect(host).toHaveJSProperty('query', 'A');
    await expect(host).toHaveJSProperty('activeOption.textContent', 'Apple');

    await page.keyboard.press('Backspace');
    await expect(options.nth(1)).toBeVisible();
    await expect(host).toHaveJSProperty('query', '');
  },
);

test(
  'moves its active option with the arrow keys, stopping at each end and skipping disabled options',
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-autocomplete label="Label">
          <slab-option>One</slab-option>
          <slab-option disabled>Two</slab-option>
          <slab-option>Three</slab-option>
        </slab-autocomplete>`,
    );

    const host = page.locator('slab-autocomplete');

    await page.getByRole('combobox').focus();

    await page.keyboard.press('ArrowUp');
    await expect(host).toHaveJSProperty('activeOption.textContent', 'One');

    await page.keyboard.press('ArrowDown');
    await expect(host).toHaveJSProperty('activeOption.textContent', 'Three');

    await page.keyboard.press('ArrowDown');
    await expect(host).toHaveJSProperty('activeOption.textContent', 'Three');

    await page.keyboard.press('ArrowUp');
    await expect(host).toHaveJSProperty('activeOption.textContent', 'One');

    // The caret stays where it was.
    await page.keyboard.type('ne');
    await page.keyboard.press('ArrowLeft');
    await page.keyboard.press('ArrowDown');

    await expect(page.getByRole('combobox')).toHaveJSProperty(
      'selectionStart',
      1,
    );
  },
);

test(
  'selects the active option on Enter, without submitting its form',
  { tag: '@keyboard' },
  async ({ addEventListener, render, page }) => {
    await render(
      () =>
        html`<form>
          <slab-autocomplete label="Label" name="name">
            <slab-option value="one">One</slab-option>
            <slab-option value="two">Two</slab-option>
          </slab-autocomplete>
        </form>`,
    );

    const host = page.locator('slab-autocomplete');

    await addEventListener(page.locator('form'), 'submit', {
      preventDefault: true,
    });

    await page.getByRole('combobox').focus();
    await page.keyboard.type('tw');

    await expect(host).toDispatchEvents(
      () => page.keyboard.press('Enter'),
      [
        { type: 'input', bubbles: true, cancelable: false, composed: true },
        { type: 'change', bubbles: true, cancelable: false, composed: true },
      ],
    );

    await expect(page.locator('form')).not.toDispatchEvents(
      () => page.keyboard.press('Enter'),
      [{ type: 'submit' }],
    );

    await expect(host).toHaveJSProperty('value', 'two');

    await expect(page.locator('slab-option').nth(1)).toHaveJSProperty(
      'selected',
      true,
    );

    // What's typed is left as it is. It only filters.
    await expect(page.getByRole('combobox')).toHaveValue('tw');
  },
);

test(
  'toggles options on Enter, and with Shift and the arrow keys, when multiple',
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-autocomplete label="Label" multiple>
          <slab-option value="one">One</slab-option>
          <slab-option value="two">Two</slab-option>
          <slab-option value="three">Three</slab-option>
        </slab-autocomplete>`,
    );

    const host = page.locator('slab-autocomplete');

    await page.getByRole('combobox').focus();
    await page.keyboard.press('Enter');
    await page.keyboard.press('Shift+ArrowDown');
    await expect(host).toHaveJSProperty('values', ['one', 'two']);

    await page.keyboard.press('Enter');
    await expect(host).toHaveJSProperty('values', ['one']);
  },
);

test(
  'leaves Space, Home, End and shortcuts to its input',
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-autocomplete label="Label" multiple>
          <slab-option>Red grape</slab-option>
          <slab-option>Red apple</slab-option>
        </slab-autocomplete>`,
    );

    const host = page.locator('slab-autocomplete');
    const input = page.getByRole('combobox');

    await input.focus();
    await page.keyboard.type('red g');

    await expect(input).toHaveValue('red g');
    await expect(host).toHaveJSProperty('values', []);
    await expect(page.locator('slab-option').nth(1)).toBeHidden();

    await page.keyboard.press('Home');
    await expect(input).toHaveJSProperty('selectionStart', 0);

    await expect(host).toHaveJSProperty(
      'activeOption.textContent',
      'Red grape',
    );

    await page.keyboard.press('End');
    await expect(input).toHaveJSProperty('selectionStart', 5);

    // Select All selects what's typed rather than every Option.
    await page.keyboard.press('ControlOrMeta+A');
    await page.keyboard.press('Backspace');

    await expect(input).toHaveValue('');
    await expect(host).toHaveJSProperty('values', []);
  },
);

test(
  'empties its input on Escape, leaving Escape alone once it is empty',
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<div>
          <slab-autocomplete label="Label">
            <slab-option>One</slab-option>
            <slab-option>Two</slab-option>
          </slab-autocomplete>
        </div>`,
    );

    const host = page.locator('slab-autocomplete');

    await page.getByRole('combobox').focus();
    await page.keyboard.type('Tw');
    await expect(page.locator('slab-option').nth(0)).toBeHidden();

    // Stopped, so a Dialog or Popover around it stays open.
    await expect(page.locator('div').first()).not.toDispatchEvents(
      () => page.keyboard.press('Escape'),
      [{ type: 'keydown' }],
    );

    await expect(page.getByRole('combobox')).toHaveValue('');
    await expect(host).toHaveJSProperty('query', '');
    await expect(page.locator('slab-option').nth(0)).toBeVisible();

    await expect(page.locator('div').first()).toDispatchEvents(
      () => page.keyboard.press('Escape'),
      [{ type: 'keydown' }],
    );
  },
);

test(
  'leaves Enter to an input method while it is composing',
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-autocomplete label="Label">
          <slab-option>One</slab-option>
        </slab-autocomplete>`,
    );

    const host = page.locator('slab-autocomplete');

    await page.getByRole('combobox').focus();

    await page.getByRole('combobox').evaluate((element) => {
      element.dispatchEvent(
        new KeyboardEvent('keydown', {
          bubbles: true,
          composed: true,
          isComposing: true,
          key: 'Enter',
        }),
      );

      element.dispatchEvent(
        new KeyboardEvent('keydown', {
          altKey: true,
          bubbles: true,
          composed: true,
          key: 'ArrowDown',
        }),
      );
    });

    await expect(host).toHaveJSProperty('value', '');
  },
);

test(
  'tells screenreaders how many options are left once typing pauses',
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-autocomplete label="Label">
          <slab-option>Apple</slab-option>
          <slab-option>Apricot</slab-option>
          <slab-option>Banana</slab-option>
        </slab-autocomplete>`,
    );

    await page.evaluate(() => {
      const announcements: string[] = [];

      Object.assign(globalThis, { announcements });

      Object.defineProperty(Element.prototype, 'ariaNotify', {
        configurable: true,
        value(message: string) {
          announcements.push(message);
        },
      });
    });

    const announcements = () =>
      page.evaluate(() =>
        (
          globalThis as unknown as { announcements: string[] }
        ).announcements.filter((message) => message.endsWith('results')),
      );

    await page.getByRole('combobox').pressSequentially('ap');
    await expect.poll(announcements).toStrictEqual(['2 results']);

    await page.keyboard.type('z');
    await expect.poll(announcements).toStrictEqual(['2 results', 'No results']);
  },
);

test(
  'tells screenreaders what is slotted into "empty" when nothing matches, and the count from `resultsLabel` when set',
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-autocomplete label="Label">
          <slab-option>Apple</slab-option>
          <span slot="empty">Nothing found</span>
        </slab-autocomplete>`,
    );

    await page
      .locator('slab-autocomplete')
      .evaluate<void, void, Autocomplete>((element) => {
        element.resultsLabel = (count) => `${count} fruit`;
      });

    await page.evaluate(() => {
      const announcements: string[] = [];

      Object.assign(globalThis, { announcements });

      Object.defineProperty(Element.prototype, 'ariaNotify', {
        configurable: true,
        value(message: string) {
          announcements.push(message);
        },
      });
    });

    const announcements = () =>
      page.evaluate(() =>
        (
          globalThis as unknown as { announcements: string[] }
        ).announcements.filter((message) => !message.startsWith('Apple')),
      );

    await page.getByRole('combobox').pressSequentially('a');
    await expect.poll(announcements).toStrictEqual(['1 fruit']);

    await page.keyboard.type('z');

    await expect
      .poll(announcements)
      .toStrictEqual(['1 fruit', 'Nothing found']);
  },
);

test(
  'keeps a popover it is in open when Escape empties its input',
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-popover label="Labels" open>
          <button slot="anchor" type="button">Labels</button>

          <slab-autocomplete label="Label">
            <slab-option>One</slab-option>
          </slab-autocomplete>
        </slab-popover>`,
    );

    const popover = page.locator('slab-popover');

    await page.getByRole('combobox').focus();
    await page.keyboard.type('On');
    await page.keyboard.press('Escape');

    await expect(page.getByRole('combobox')).toHaveValue('');
    await expect(popover).toHaveJSProperty('open', true);

    await page.keyboard.press('Escape');
    await expect(popover).toHaveJSProperty('open', false);
  },
);

test(
  'moves the active Option with the keyboard while `reorderable`',
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-autocomplete label="Label" reorderable>
          <slab-option>One</slab-option>
          <slab-option>Two</slab-option>
          <slab-option>Three</slab-option>
        </slab-autocomplete>`,
    );

    const options = page.locator('slab-option');

    await page.keyboard.press('Tab');
    await page.keyboard.press('ArrowDown');

    await expect(options.filter({ hasText: 'Two' })).toDispatchEvents(
      () => page.keyboard.press('ControlOrMeta+Shift+ArrowUp'),
      [{ type: 'move' }],
    );

    await expect(options).toHaveText(['Two', 'One', 'Three']);

    // The input is what has focus, so it's described with the keys.
    await expect(page.getByRole('combobox')).toHaveAccessibleDescription(
      /^To move the active item/,
    );
  },
);

test(
  'moves nothing with the keyboard while `reorderable` and no Option matches',
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-autocomplete label="Label" reorderable
          ><slab-option>One</slab-option
          ><slab-option>Two</slab-option></slab-autocomplete
        >`,
    );

    await page.keyboard.press('Tab');
    await page.keyboard.type('Four');
    await page.keyboard.press('ControlOrMeta+Shift+ArrowDown');

    await expect(page.locator('slab-option')).toHaveText(['One', 'Two']);
  },
);
