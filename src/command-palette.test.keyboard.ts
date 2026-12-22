import { html } from 'lit';
import { expect, test } from './playwright/test.js';
import type CommandPalette from './command-palette.js';

test(
  'focuses its input when opened, with its first option active',
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<button>Outside</button>

          <slab-command-palette label="Label" modal open>
            <slab-option>One</slab-option>
            <slab-option>Two</slab-option>
          </slab-command-palette>`,
    );

    await expect(page.getByRole('combobox')).toBeFocused();

    await expect(page.locator('slab-command-palette')).toHaveJSProperty(
      'activeOption.textContent',
      'One',
    );
  },
);

test(
  'filters its options when typed into, ignoring case, and makes the first match active',
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-command-palette label="Label" modal open>
          <slab-option>Apple</slab-option>
          <slab-option>Banana</slab-option>
          <slab-option>Grape</slab-option>
        </slab-command-palette>`,
    );

    const host = page.locator('slab-command-palette');
    const options = page.locator('slab-option');

    await page.keyboard.press('ArrowDown');
    await expect(host).toHaveJSProperty('activeOption.textContent', 'Banana');

    await expect(host).toDispatchEvents(
      () => page.keyboard.type('AP'),
      [
        { type: 'input', bubbles: true, cancelable: false, composed: true },
        { type: 'input', bubbles: true, cancelable: false, composed: true },
      ],
    );

    await expect(host).toHaveJSProperty('query', 'AP');
    await expect(options.nth(0)).toBeVisible();
    await expect(options.nth(1)).toBeHidden();
    await expect(options.nth(2)).toBeVisible();

    // Back to the first match, so Enter runs the best one.
    await expect(host).toHaveJSProperty('activeOption.textContent', 'Apple');

    await page.keyboard.press('ArrowDown');
    await expect(host).toHaveJSProperty('activeOption.textContent', 'Grape');

    // Any change to what's typed moves back to the first match, even when the
    // active one still matches.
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
        html`<slab-command-palette label="Label" modal open>
          <slab-option>One</slab-option>
          <slab-option disabled>Two</slab-option>
          <slab-option>Three</slab-option>
        </slab-command-palette>`,
    );

    const host = page.locator('slab-command-palette');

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
  'runs the active option on Enter, closing with it as its `returnValue`',
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<button>Outside</button>

          <slab-command-palette label="Label">
            <slab-option value="one">One</slab-option>
            <slab-option id="two" value="two">Two</slab-option>
          </slab-command-palette>`,
    );

    const host = page.locator('slab-command-palette');

    await page.getByRole('button').focus();

    await host.evaluate((element) => {
      element.setAttribute('open', '');
    });

    await expect(page.getByRole('combobox')).toBeFocused();

    await page.keyboard.press('ArrowDown');

    await expect(host).toDispatchEvents(
      () => page.keyboard.press('Enter'),
      [
        {
          type: 'run',
          bubbles: true,
          cancelable: false,
          composed: true,
          target: 'two',
        },
        { type: 'close', bubbles: false, cancelable: false, composed: false },
      ],
    );

    await expect(page.getByTestId('dialog')).toBeHidden();
    await expect(host).toHaveJSProperty('open', false);
    await expect(host).toHaveJSProperty('returnValue', 'two');

    // The `<dialog>` puts focus back where it was.
    await expect(page.getByRole('button')).toBeFocused();
  },
);

test(
  'does nothing on Enter when no option matches',
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<form>
          <slab-command-palette label="Label" modal open>
            <slab-option>One</slab-option>
          </slab-command-palette>
        </form>`,
    );

    const host = page.locator('slab-command-palette');

    await page.keyboard.type('z');

    await expect(host).not.toDispatchEvents(
      () => page.keyboard.press('Enter'),
      [{ type: 'close' }, { type: 'submit' }],
    );

    await expect(host).toHaveJSProperty('open', true);
    await expect(host).toHaveJSProperty('activeOption', null);
  },
);

test(
  'leaves Enter to an input method while it is composing',
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-command-palette label="Label" modal open>
          <slab-option>One</slab-option>
        </slab-command-palette>`,
    );

    const host = page.locator('slab-command-palette');

    await page.getByRole('combobox').evaluate((element) => {
      element.dispatchEvent(
        new KeyboardEvent('keydown', {
          bubbles: true,
          composed: true,
          isComposing: true,
          key: 'Enter',
        }),
      );

      // Safari sends the Enter that ends a composition without
      // \`isComposing\`, but with a \`keyCode\` of 229.
      const safariEnter = new KeyboardEvent('keydown', {
        bubbles: true,
        composed: true,
        key: 'Enter',
      });

      Object.defineProperty(safariEnter, 'keyCode', { value: 229 });
      element.dispatchEvent(safariEnter);
    });

    await expect(host).toHaveJSProperty('open', true);
  },
);

test(
  'closes with an empty `returnValue` on Escape',
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-command-palette label="Label" modal open>
          <slab-option>One</slab-option>
        </slab-command-palette>`,
    );

    const host = page.locator('slab-command-palette');

    await page.keyboard.type('On');

    await expect(host).toDispatchEvents(
      () => page.keyboard.press('Escape'),
      [
        { type: 'cancel', bubbles: false, cancelable: true, composed: false },
        { type: 'close', bubbles: false, cancelable: false, composed: false },
      ],
    );

    await expect(host).toHaveJSProperty('open', false);
    await expect(host).toHaveJSProperty('returnValue', '');
  },
);

test(
  'starts afresh each time it opens',
  { tag: '@keyboard' },
  async ({ callMethod, render, page }) => {
    await render(
      () =>
        html`<slab-command-palette label="Label" modal open>
          <slab-option value="one">One</slab-option>
          <slab-option value="two">Two</slab-option>
        </slab-command-palette>`,
    );

    const host = page.locator('slab-command-palette');
    const options = page.locator('slab-option');

    await page.keyboard.type('Tw');
    await page.keyboard.press('Enter');

    await expect(host).toHaveJSProperty('returnValue', 'two');

    await callMethod(host, 'showModal');

    await expect(page.getByRole('combobox')).toBeFocused();
    await expect(page.getByRole('combobox')).toHaveValue('');
    await expect(host).toHaveJSProperty('query', '');
    await expect(host).toHaveJSProperty('returnValue', '');
    await expect(options.nth(0)).toBeVisible();
    await expect(host).toHaveJSProperty('activeOption.textContent', 'One');
  },
);

test(
  'moves focus to its close button on Tab',
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-command-palette label="Label" modal open>
          <slab-option>One</slab-option>
        </slab-command-palette>`,
    );

    const host = page.locator('slab-command-palette');

    await page.keyboard.press('Tab');

    await expect(page.getByRole('button', { name: 'Close' })).toBeFocused();

    await page.keyboard.press('Enter');

    await expect(host).toHaveJSProperty('open', false);
    await expect(host).toHaveJSProperty('returnValue', '');
  },
);

test(
  'tells screenreaders how many options are left once typing pauses',
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-command-palette label="Label" modal open>
          <slab-option>Apple</slab-option>
          <slab-option>Banana</slab-option>
          <slab-option>Grape</slab-option>
        </slab-command-palette>`,
    );

    // A stand-in for `ariaNotify()`, since not every browser has one, and a
    // real one can't be listened to.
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
      page.evaluate(
        () =>
          (globalThis as unknown as { announcements: string[] }).announcements,
      );

    const combobox = page.getByRole('combobox');

    await combobox.pressSequentially('ap');
    await expect.poll(announcements).toStrictEqual(['2 results']);

    await combobox.pressSequentially('p');
    await expect.poll(announcements).toStrictEqual(['2 results', '1 result']);

    await combobox.pressSequentially('z');

    await expect
      .poll(announcements)
      .toStrictEqual(['2 results', '1 result', 'No results']);
  },
);

test(
  'tells screenreaders its "empty" slot\'s text when nothing matches',
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await page.clock.install();

    await render(
      () =>
        html`<slab-command-palette label="Label" modal open>
          <slab-option>Apple</slab-option>
          <span slot="empty">Nothing found</span>
        </slab-command-palette>`,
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
      page.evaluate(
        () =>
          (globalThis as unknown as { announcements: string[] }).announcements,
      );

    const combobox = page.getByRole('combobox');

    await combobox.pressSequentially('a');
    await page.clock.runFor(500);
    expect(await announcements()).toStrictEqual(['1 result']);

    await combobox.pressSequentially('z');
    await page.clock.runFor(500);

    await expect(page.getByText('Nothing found')).toBeVisible();
    expect(await announcements()).toStrictEqual(['1 result', 'Nothing found']);
  },
);

test(
  'tells screenreaders the count from `resultsLabel` when set',
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-command-palette label="Label" modal open>
          <slab-option>Apple</slab-option>
        </slab-command-palette>`,
    );

    await page
      .locator('slab-command-palette')
      .evaluate<void, void, CommandPalette>((element) => {
        element.resultsLabel = (count) => `${count} commands`;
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

    await page.getByRole('combobox').pressSequentially('a');

    await expect
      .poll(() =>
        page.evaluate(
          () =>
            (globalThis as unknown as { announcements: string[] })
              .announcements,
        ),
      )
      .toStrictEqual(['1 commands']);
  },
);

// Safari's VoiceOver didn't speak an announcement made on the host, which is
// outside the modal dialog. Where there's no `ariaNotify()`, the live regions
// have to be in the dialog too, since everything outside it is inert.
test(
  'announces from inside its modal dialog',
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await page.clock.install();

    await render(
      () =>
        html`<slab-command-palette label="Label" modal open>
          <slab-option>Apple</slab-option>
        </slab-command-palette>`,
    );

    await page.evaluate(() => {
      const notifiers: string[] = [];

      Object.assign(globalThis, { notifiers });

      Object.defineProperty(Element.prototype, 'ariaNotify', {
        configurable: true,
        value(this: Element) {
          notifiers.push(this.localName);
        },
      });
    });

    await page.getByRole('combobox').pressSequentially('a');
    await page.clock.runFor(500);

    expect(
      await page.evaluate(
        () => (globalThis as unknown as { notifiers: string[] }).notifiers,
      ),
    ).toStrictEqual(['input']);

    // Without `ariaNotify()`, through live regions.
    await page.evaluate(() => {
      Object.defineProperty(Element.prototype, 'ariaNotify', {
        configurable: true,
        value: undefined,
      });
    });

    await page.getByRole('combobox').pressSequentially('z');
    await page.clock.runFor(600);

    expect(
      await page
        .locator('slab-command-palette')
        .evaluate(
          (element) =>
            element.shadowRoot?.querySelector('dialog [data-slab-announcer]')
              ?.parentElement?.localName,
        ),
    ).toBe('dialog');
  },
);
