import { html } from 'lit';
import { expect, test } from './playwright/test.js';
import type TokenField from './token-field.js';

test(
  'opens its listbox when a trigger is typed, filtered by what follows',
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-token-field label="Label">
          <slab-option value="1">Ann Lee</slab-option>
          <slab-option value="2">Bo Chen</slab-option>
          <slab-option value="3">Cy Annis</slab-option>
        </slab-token-field>`,
    );

    const host = page.locator('slab-token-field');
    const options = page.locator('slab-option');
    const textbox = page.getByRole('textbox');

    await textbox.pressSequentially('Hi ');

    await expect(page.getByRole('listbox')).toBeHidden();

    await expect(host).toDispatchEvents(
      () => page.keyboard.press('@'),
      [{ type: 'input' }, { type: 'search' }],
    );

    await expect(page.getByRole('listbox')).toBeVisible();
    await expect(host).toHaveJSProperty('trigger', '@');
    await expect(host).toHaveJSProperty('query', '');
    await expect(options).toHaveCount(3);

    await textbox.pressSequentially('ann');

    await expect(host).toHaveJSProperty('query', 'ann');
    await expect(options.nth(0)).toBeVisible();
    await expect(options.nth(1)).toBeHidden();
    await expect(options.nth(2)).toBeVisible();

    // The first is active, so Enter chooses it.
    await expect(host).toHaveJSProperty(
      'activeOption',
      await options.nth(0).elementHandle(),
    );

    expect(
      await host.evaluate((element: TokenField) =>
        element.matches(':state(open)'),
      ),
    ).toBe(true);

    await page.keyboard.press('ArrowDown');

    await expect(host).toHaveJSProperty(
      'activeOption',
      await options.nth(2).elementHandle(),
    );

    // Stops at the end.
    await page.keyboard.press('ArrowDown');

    await expect(host).toHaveJSProperty(
      'activeOption',
      await options.nth(2).elementHandle(),
    );

    await page.keyboard.press('ArrowUp');

    await expect(host).toHaveJSProperty(
      'activeOption',
      await options.nth(0).elementHandle(),
    );

    // Set from code, and Enter chooses it.
    await host.evaluate<void, void, TokenField>((element) => {
      element.activeOption = element.options[2] ?? null;
    });

    await page.keyboard.press('Enter');

    await expect(host).toHaveJSProperty('value', 'Hi @Cy Annis ');
  },
);

test(
  'adds a token for the Option chosen with Enter',
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-token-field label="Label" name="message">
          <slab-option value="u1">Ann Lee</slab-option>
          <slab-option value="u2">Bo Chen</slab-option>
        </slab-token-field>`,
    );

    const host = page.locator('slab-token-field');

    await page.getByRole('textbox').pressSequentially('Hi @bo');

    await expect(host).toDispatchEvents(
      () => page.keyboard.press('Enter'),
      [{ type: 'input' }],
    );

    await expect(page.getByRole('listbox')).toBeHidden();
    await expect(host).toHaveJSProperty('value', 'Hi @Bo Chen ');
    await expect(host).toHaveJSProperty('query', '');
    await expect(host).toHaveJSProperty('trigger', '');

    await expect(host).toHaveJSProperty('tokens', [
      { start: 3, text: '@Bo Chen', value: 'u2' },
    ]);

    await expect(page.locator('[part~="token"]')).toHaveText('@Bo Chen');

    // Typing goes on after the space.
    await page.keyboard.type('hi');

    await expect(host).toHaveJSProperty('value', 'Hi @Bo Chen hi');

    await expect(host).toHaveJSProperty('tokens', [
      { start: 3, text: '@Bo Chen', value: 'u2' },
    ]);
  },
);

test(
  'adds a token for the Option chosen with Tab, before a space already there',
  { tag: '@keyboard' },
  async ({ render, page, setProperty }) => {
    await render(
      () =>
        html`<slab-token-field label="Label">
          <slab-option value="u1">Ann Lee</slab-option>
        </slab-token-field>`,
    );

    const host = page.locator('slab-token-field');
    const textbox = page.getByRole('textbox');

    await setProperty(host, 'value', ' there');
    await textbox.focus();
    await page.keyboard.press('Home');
    await page.keyboard.type('@an');
    await page.keyboard.press('Tab');

    await expect(host).toHaveJSProperty('value', '@Ann Lee there');
    await expect(textbox).toBeFocused();

    expect(
      await host.evaluate((element: TokenField) => element.selectionStart),
    ).toBe(9);
  },
);

test(
  'closes on Escape and leaves what was typed as text',
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-token-field label="Label">
          <slab-option value="u1">Ann Lee</slab-option>
        </slab-token-field>`,
    );

    const host = page.locator('slab-token-field');

    await page.getByRole('textbox').pressSequentially('@a');
    await page.keyboard.press('Escape');

    await expect(page.getByRole('listbox')).toBeHidden();

    // Typing on doesn't open it again.
    await page.keyboard.type('n');

    await expect(page.getByRole('listbox')).toBeHidden();
    await expect(host).toHaveJSProperty('query', '');

    // Enter is the textarea's again.
    await page.keyboard.press('Enter');

    await expect(host).toHaveJSProperty('value', '@an\n');
    await expect(host).toHaveJSProperty('tokens', []);

    // A new trigger opens it.
    await page.keyboard.type('@');

    await expect(page.getByRole('listbox')).toBeVisible();
  },
);

test(
  'leaves Escape alone while closed',
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await render(
      () => html`<slab-token-field label="Label"></slab-token-field>`,
    );

    const isPrevented = await page.getByRole('textbox').evaluate((textarea) => {
      textarea.focus();

      const event = new KeyboardEvent('keydown', {
        bubbles: true,
        cancelable: true,
        composed: true,
        key: 'Escape',
      });

      textarea.dispatchEvent(event);

      return event.defaultPrevented;
    });

    expect(isPrevented).toBe(false);
  },
);

test(
  'starts a search only at the start of a word',
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-token-field label="Label">
          <slab-option value="u1">Ann Lee</slab-option>
        </slab-token-field>`,
    );

    const textbox = page.getByRole('textbox');

    // An email address.
    await textbox.pressSequentially('ann@');

    await expect(page.getByRole('listbox')).toBeHidden();

    await textbox.pressSequentially(' (@');

    await expect(page.getByRole('listbox')).toBeVisible();

    // A space ends it.
    await textbox.pressSequentially('ann ');

    await expect(page.getByRole('listbox')).toBeHidden();
  },
);

test(
  'closes when nothing matches and opens again when something does',
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-token-field label="Label">
          <slab-option value="u1">Ann Lee</slab-option>
        </slab-token-field>`,
    );

    await page.getByRole('textbox').pressSequentially('@z');

    await expect(page.getByRole('listbox')).toBeHidden();

    // With nothing open, Enter is the textarea's.
    await page.keyboard.press('Backspace');

    await expect(page.getByRole('listbox')).toBeVisible();
  },
);

test(
  'takes each of `triggers`',
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-token-field label="Label" triggers="@/">
          <slab-option value="summarize">summarize</slab-option>
        </slab-token-field>`,
    );

    const host = page.locator('slab-token-field');

    await page.getByRole('textbox').pressSequentially('/sum');

    await expect(host).toHaveJSProperty('trigger', '/');
    await page.keyboard.press('Enter');

    await expect(host).toHaveJSProperty('tokens', [
      { start: 0, text: '/summarize', value: 'summarize' },
    ]);
  },
);

test(
  'removes a whole token with Backspace at its end',
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-token-field label="Label">
          <slab-option value="u1">Ann Lee</slab-option>
        </slab-token-field>`,
    );

    const host = page.locator('slab-token-field');

    await page.getByRole('textbox').pressSequentially('Hi @an');
    await page.keyboard.press('Enter');

    // The space after it.
    await page.keyboard.press('Backspace');

    await expect(host).toHaveJSProperty('value', 'Hi @Ann Lee');

    await expect(host).toDispatchEvents(
      () => page.keyboard.press('Backspace'),
      [{ type: 'input' }],
    );

    await expect(host).toHaveJSProperty('value', 'Hi ');
    await expect(host).toHaveJSProperty('tokens', []);

    // It's undone as the user's own edit, token and all.
    await page.keyboard.press('ControlOrMeta+z');

    await expect(host).toHaveJSProperty('value', 'Hi @Ann Lee');

    await expect(host).toHaveJSProperty('tokens', [
      { start: 3, text: '@Ann Lee', value: 'u1' },
    ]);

    // And redone.
    await page.keyboard.press('ControlOrMeta+Shift+z');

    await expect(host).toHaveJSProperty('value', 'Hi ');
    await expect(host).toHaveJSProperty('tokens', []);
  },
);

test(
  'removes a whole token with Delete at its start',
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-token-field label="Label">
          <slab-option value="u1">Ann Lee</slab-option>
        </slab-token-field>`,
    );

    const host = page.locator('slab-token-field');

    await page.getByRole('textbox').pressSequentially('@an');
    await page.keyboard.press('Enter');
    await page.keyboard.type('!');
    await page.keyboard.press('Home');
    await page.keyboard.press('Delete');

    await expect(host).toHaveJSProperty('value', ' !');
    await expect(host).toHaveJSProperty('tokens', []);

    // Not a token any more, so a character at a time.
    await page.keyboard.press('Delete');

    await expect(host).toHaveJSProperty('value', '!');
  },
);

test(
  'steps over a token with the arrow keys',
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-token-field label="Label">
          <slab-option value="u1">Ann Lee</slab-option>
        </slab-token-field>`,
    );

    const host = page.locator('slab-token-field');

    const caret = () =>
      host.evaluate((element: TokenField) => [
        element.selectionStart,
        element.selectionEnd,
      ]);

    await page.getByRole('textbox').pressSequentially('a @an');
    await page.keyboard.press('Enter');
    await page.keyboard.press('ArrowLeft');

    expect(await caret()).toStrictEqual([10, 10]);

    await page.keyboard.press('ArrowLeft');

    expect(await caret()).toStrictEqual([2, 2]);

    await page.keyboard.press('ArrowRight');

    expect(await caret()).toStrictEqual([10, 10]);

    // With Shift, the selection grows over all of it.
    await page.keyboard.press('Shift+ArrowLeft');

    expect(await caret()).toStrictEqual([2, 10]);

    await page.keyboard.press('Shift+ArrowLeft');

    expect(await caret()).toStrictEqual([1, 10]);

    // And shrinks back.
    await page.keyboard.press('Shift+ArrowRight');
    await page.keyboard.press('Shift+ArrowRight');

    expect(await caret()).toStrictEqual([10, 10]);

    await page.keyboard.press('ArrowLeft');
    await page.keyboard.press('Shift+ArrowRight');

    expect(await caret()).toStrictEqual([2, 10]);

    // Without Shift, a selection collapses as the browser has it.
    await page.keyboard.press('ArrowRight');

    expect(await caret()).toStrictEqual([10, 10]);
  },
);

test(
  'moves a caret that lands inside a token to its nearer edge',
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-token-field label="Label">
          <slab-option value="u1">Ann Lee</slab-option>
        </slab-token-field>`,
    );

    const host = page.locator('slab-token-field');

    const caret = () =>
      host.evaluate((element: TokenField) => [
        element.selectionStart,
        element.selectionEnd,
      ]);

    await page.getByRole('textbox').pressSequentially('@an');
    await page.keyboard.press('Enter');
    await page.keyboard.type('\nxy');

    // From the end of the second line to inside the token, on the first.
    await page.keyboard.press('ArrowUp');

    expect(await caret()).toStrictEqual([0, 0]);
  },
);

test(
  'grows a selection that starts or ends inside a token to take all of it',
  { tag: '@keyboard' },
  async ({ render, page, setProperty }) => {
    await render(
      () =>
        html`<slab-token-field
          label="Label"
          value="a @Ann b"
        ></slab-token-field>`,
    );

    const host = page.locator('slab-token-field');

    await setProperty(host, 'tokens', [
      { start: 2, text: '@Ann', value: 'u1' },
    ]);

    await host.evaluate((element: TokenField) => {
      element.focus();
      element.setSelectionRange(4, 7, 'backward');
    });

    // Any key that moves nothing, once it's released.
    await page.keyboard.press('Shift');

    expect(
      await host.evaluate((element: TokenField) => [
        element.selectionStart,
        element.selectionEnd,
        element.shadowRoot?.querySelector('textarea')?.selectionDirection,
      ]),
    ).toStrictEqual([2, 7, 'backward']);

    await host.evaluate((element: TokenField) => {
      element.setSelectionRange(0, 4);
    });

    await page.keyboard.press('Shift');

    expect(
      await host.evaluate((element: TokenField) => [
        element.selectionStart,
        element.selectionEnd,
      ]),
    ).toStrictEqual([0, 6]);
  },
);

test(
  'has a chosen token by the time it dispatches "input"',
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<form>
          <slab-token-field label="Label" name="text" token-name="id">
            <slab-option value="u1">Ann</slab-option>
          </slab-token-field>
        </form>`,
    );

    await page.getByRole('textbox').pressSequentially('@an');

    // Awaited, so it's listening before the key's pressed.
    const heard = await page
      .locator('slab-token-field')
      .evaluateHandle((element) => {
        const heard: unknown[] = [];

        element.addEventListener('input', () => {
          const form = element.closest('form');

          heard.push(
            'tokens' in element && element.tokens,
            form && new FormData(form).getAll('id'),
          );
        });

        return heard;
      });

    await page.keyboard.press('Enter');

    await expect
      .poll(() => heard.jsonValue())
      .toStrictEqual([[{ start: 0, text: '@Ann', value: 'u1' }], ['u1']]);
  },
);

test(
  'puts a chosen token back when its choice is redone',
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-token-field label="Label">
          <slab-option value="u1">Ann</slab-option>
        </slab-token-field>`,
    );

    const host = page.locator('slab-token-field');
    const tokens = [{ start: 3, text: '@Ann', value: 'u1' }];

    await page.getByRole('textbox').pressSequentially('Hi @an');
    await page.keyboard.press('Enter');
    await expect(host).toHaveJSProperty('tokens', tokens);

    // More than once, so it's only ever put back the once.
    for (let index = 0; index < 2; index++) {
      await page.keyboard.press('ControlOrMeta+z');
      await expect(host).toHaveJSProperty('tokens', []);

      await page.keyboard.press('ControlOrMeta+Shift+z');
      await expect(host).toHaveJSProperty('value', 'Hi @Ann ');
      await expect(host).toHaveJSProperty('tokens', tokens);
    }
  },
);

test(
  'puts a token back once when it is chosen again after being undone',
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-token-field label="Label"
          ><slab-option value="u1">Ann</slab-option></slab-token-field
        >`,
    );

    const host = page.locator('slab-token-field');
    const tokens = [{ start: 0, text: '@Ann', value: 'u1' }];

    await page.getByRole('textbox').pressSequentially('@an');
    await page.keyboard.press('Enter');
    await page.keyboard.press('ControlOrMeta+z');
    await expect(host).toHaveJSProperty('value', '@an');

    // Typed again, so the search for it opens again. Undoing selects what it
    // puts back in some browsers.
    await page.keyboard.press('End');
    await page.keyboard.press('Backspace');
    await page.keyboard.type('n');
    await page.keyboard.press('Enter');
    await expect(host).toHaveJSProperty('tokens', tokens);

    await page.keyboard.press('ControlOrMeta+z');
    await expect(host).toHaveJSProperty('tokens', []);

    await page.keyboard.press('ControlOrMeta+Shift+z');
    await expect(host).toHaveJSProperty('tokens', tokens);
  },
);
