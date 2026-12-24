import { html } from 'lit';
import { expect, test } from './playwright/test.js';
import type TokenField from './token-field.js';

test('defines itself', { tag: '@miscellaneous' }, async ({ render, page }) => {
  await render(() => html`<slab-token-field label="Label"></slab-token-field>`);

  await expect(page.locator('slab-token-field')).toBeInTheCustomElementRegistry(
    'slab-token-field',
  );
});

test(
  'keeps only the tokens that are in place',
  { tag: '@miscellaneous' },
  async ({ render, page, setProperty }) => {
    await render(
      () =>
        html`<slab-token-field
          label="Label"
          value="@Ann and @Bo"
        ></slab-token-field>`,
    );

    const host = page.locator('slab-token-field');

    await setProperty(host, 'tokens', [
      { start: 9, text: '@Bo', value: 'u2' },
      // Overlaps the one before it.
      { start: 1, text: 'Ann', value: 'x' },
      { start: 0, text: '@Ann', value: 'u1' },
      // Not where it says.
      { start: 5, text: '@Cy', value: 'u3' },
      // Empty.
      { start: 4, text: '', value: 'u4' },
    ]);

    await expect(host).toHaveJSProperty('tokens', [
      { start: 0, text: '@Ann', value: 'u1' },
      { start: 9, text: '@Bo', value: 'u2' },
    ]);

    await expect(page.locator('[part~="token"]')).toHaveText(['@Ann', '@Bo']);

    // A copy, so changing it changes nothing.
    expect(
      await host.evaluate<string, void, TokenField>((element) => {
        const [first] = element.tokens;

        if (first) {
          first.text = 'changed';
        }

        return element.tokens[0]?.text ?? '';
      }),
    ).toBe('@Ann');

    // Only those still in place.
    await setProperty(host, 'value', '@Ann or @Bo');

    await expect(host).toHaveJSProperty('tokens', [
      { start: 0, text: '@Ann', value: 'u1' },
    ]);
  },
);

test(
  'keeps a token when typing beside it, and moves those after an edit',
  { tag: '@miscellaneous' },
  async ({ render, page, setProperty }) => {
    await render(
      () =>
        html`<slab-token-field
          label="Label"
          value="@Ann @Bo"
        ></slab-token-field>`,
    );

    const host = page.locator('slab-token-field');

    await setProperty(host, 'tokens', [
      { start: 0, text: '@Ann', value: 'u1' },
      { start: 5, text: '@Bo', value: 'u2' },
    ]);

    await host.evaluate<void, void, TokenField>((element) => {
      element.focus();
      element.setSelectionRange(4, 4);
    });

    // An "@" next to one isn't taken for an edit inside it.
    await page.keyboard.type('@');

    await expect(host).toHaveJSProperty('value', '@Ann@ @Bo');

    await expect(host).toHaveJSProperty('tokens', [
      { start: 0, text: '@Ann', value: 'u1' },
      { start: 6, text: '@Bo', value: 'u2' },
    ]);

    await host.evaluate<void, void, TokenField>((element) => {
      element.setSelectionRange(0, 0);
    });

    await page.keyboard.type('@');

    await expect(host).toHaveJSProperty('tokens', [
      { start: 1, text: '@Ann', value: 'u1' },
      { start: 7, text: '@Bo', value: 'u2' },
    ]);
  },
);

test(
  'turns a token edited part-way into text',
  { tag: '@miscellaneous' },
  async ({ render, page, setProperty }) => {
    await render(
      () =>
        html`<slab-token-field
          label="Label"
          value="@Ann Lee!"
        ></slab-token-field>`,
    );

    const host = page.locator('slab-token-field');

    await setProperty(host, 'tokens', [
      { start: 0, text: '@Ann Lee', value: 'u1' },
    ]);

    await host.evaluate<void, void, TokenField>((element) => {
      element.focus();
      element.setSelectionRange(2, 7);
    });

    await page.keyboard.type('x');

    await expect(host).toHaveJSProperty('value', '@Axe!');
    await expect(host).toHaveJSProperty('tokens', []);
    await expect(page.locator('[part~="token"]')).toHaveCount(0);
  },
);

test(
  'inserts a token from code',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-token-field label="Label" value="Hi !"></slab-token-field>`,
    );

    const host = page.locator('slab-token-field');

    await expect(host).not.toDispatchEvents(
      () =>
        host.evaluate<void, void, TokenField>((element) => {
          element.setSelectionRange(3, 3);
          element.insertToken('@Ann', 'u1');
          element.insertToken('#red');
        }),
      [{ type: 'input' }, { type: 'change' }],
    );

    await expect(host).toHaveJSProperty('value', 'Hi @Ann#red!');

    await expect(host).toHaveJSProperty('tokens', [
      { start: 3, text: '@Ann', value: 'u1' },
      { start: 7, text: '#red', value: '#red' },
    ]);

    expect(
      await host.evaluate((element: TokenField) => element.selectionStart),
    ).toBe(11);
  },
);

test(
  'inserts a token from code before it first renders',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () => html`<slab-token-field label="Label"></slab-token-field>`,
    );

    const result = await page.evaluate(() => {
      const Constructor = customElements.get('slab-token-field') as
        (new () => TokenField) | undefined;

      if (!Constructor) {
        return null;
      }

      const element = new Constructor();
      element.value = 'Hi ';
      element.insertToken('@Ann', 'u1');

      // A detached textarea stands in, so these work too.
      element.selectionStart = 1;
      element.selectionEnd = 2;
      element.setSelectionRange(0, 1);

      return { tokens: element.tokens, value: element.value };
    });

    expect(result).toStrictEqual({
      tokens: [{ start: 3, text: '@Ann', value: 'u1' }],
      value: 'Hi @Ann',
    });
  },
);

test(
  'has the selection of a textarea',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-token-field label="Label" value="Hello"></slab-token-field>`,
    );

    const host = page.locator('slab-token-field');

    expect(
      await host.evaluate<number[], void, TokenField>((element) => {
        element.selectionStart = 1;
        element.selectionEnd = 3;

        const set = [element.selectionStart, element.selectionEnd];

        element.select();

        return [...set, element.selectionStart, element.selectionEnd];
      }),
    ).toStrictEqual([1, 3, 0, 5]);
  },
);

test(
  'filters by `filter`, which is given the trigger',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-token-field label="Label" triggers="@/">
          <slab-option value="u1" data-trigger="@">Ann Lee</slab-option>
          <slab-option value="sum" data-trigger="/">summarize</slab-option>
        </slab-token-field>`,
    );

    const host = page.locator('slab-token-field');
    const options = page.locator('slab-option');

    await host.evaluate<void, void, TokenField>((element) => {
      element.filter = (option, query, trigger) =>
        option.dataset['trigger'] === trigger && option.text.startsWith(query);
    });

    await page.getByRole('textbox').pressSequentially('/');

    await expect(options.nth(0)).toBeHidden();
    await expect(options.nth(1)).toBeVisible();

    await page.keyboard.press('Backspace');
    await page.keyboard.type('@');

    await expect(options.nth(0)).toBeVisible();
    await expect(options.nth(1)).toBeHidden();
  },
);

test(
  'starts no search without `triggers`',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-token-field label="Label" triggers="">
          <slab-option value="u1">Ann Lee</slab-option>
        </slab-token-field>`,
    );

    await page.getByRole('textbox').pressSequentially('@a');

    await expect(page.getByRole('listbox')).toBeHidden();
  },
);

test(
  'stays open while `busy`, with its `loading` slot',
  { tag: '@miscellaneous' },
  async ({ render, page, setProperty }) => {
    await render(
      () =>
        html`<slab-token-field label="Label">
          <span slot="loading">Loading</span>
        </slab-token-field>`,
    );

    const host = page.locator('slab-token-field');

    await host.evaluate<void, void, TokenField>((element) => {
      element.addEventListener('search', () => {
        element.busy = true;
      });
    });

    await page.getByRole('textbox').pressSequentially('@a');

    await expect(page.getByRole('listbox')).toBeVisible();
    await expect(page.getByText('Loading')).toBeVisible();

    expect(
      await host.evaluate((element: TokenField) =>
        element.matches(':state(busy)'),
      ),
    ).toBe(true);

    // What it loaded is in, and the first is active.
    await host.evaluate<void, void, TokenField>((element) => {
      const option = document.createElement('slab-option');
      option.value = 'u1';
      option.textContent = 'Ann Lee';
      element.append(option);
      element.busy = false;
    });

    await expect(page.getByText('Loading')).toBeHidden();
    await expect(page.getByRole('option')).toBeVisible();

    await expect(host).toHaveJSProperty(
      'activeOption',
      await page.locator('slab-option').elementHandle(),
    );

    await setProperty(host, 'disabled', true);

    await expect(page.getByRole('listbox')).toBeHidden();
    await expect(host).toHaveJSProperty('query', '');
  },
);

test(
  'starts no search while read-only',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-token-field label="Label" readonly value="@Ann">
          <slab-option value="u1">Ann Lee</slab-option>
        </slab-token-field>`,
    );

    const host = page.locator('slab-token-field');

    await host.evaluate<void, void, TokenField>((element) => {
      element.tokens = [{ start: 0, text: '@Ann', value: 'u1' }];
      element.focus();
    });

    await page.keyboard.press('End');
    await page.keyboard.press('Backspace');

    await expect(host).toHaveJSProperty('value', '@Ann');

    expect(
      await host.evaluate((element: TokenField) =>
        element.matches(':state(readonly)'),
      ),
    ).toBe(true);
  },
);

test(
  'closes when the caret moves away, and opens again only by typing',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-token-field label="Label">
          <slab-option value="u1">Ann Lee</slab-option>
        </slab-token-field>`,
    );

    const host = page.locator('slab-token-field');

    await page.getByRole('textbox').pressSequentially('@an ok');
    await page.keyboard.press('Home');

    await expect(page.getByRole('listbox')).toBeHidden();

    // Back to the end of "@an".
    await host.evaluate<void, void, TokenField>((element) => {
      element.setSelectionRange(3, 3);
    });

    await page.keyboard.press('Shift');

    await expect(page.getByRole('listbox')).toBeHidden();

    await page.keyboard.press('ArrowLeft');

    // Moving within the search keeps it.
    await page.keyboard.press('Backspace');
    await page.keyboard.type('a');

    await expect(page.getByRole('listbox')).toBeVisible();

    await page.keyboard.press('ArrowRight');

    await expect(page.getByRole('listbox')).toBeVisible();
    await expect(host).toHaveJSProperty('query', 'an');

    // A selection ends it.
    await page.keyboard.press('Shift+ArrowLeft');

    await expect(page.getByRole('listbox')).toBeHidden();
  },
);

test(
  'leaves keys to an input method while it composes',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-token-field label="Label">
          <slab-option value="u1">Ann Lee</slab-option>
        </slab-token-field>`,
    );

    await page.getByRole('textbox').pressSequentially('@');

    const isPrevented = await page.getByRole('textbox').evaluate((textarea) => {
      const event = new KeyboardEvent('keydown', {
        bubbles: true,
        cancelable: true,
        isComposing: true,
        key: 'Enter',
      });

      textarea.dispatchEvent(event);

      return event.defaultPrevented;
    });

    expect(isPrevented).toBe(false);
  },
);

test(
  'leaves modified keys and selections to the textarea',
  { tag: '@miscellaneous' },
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

    const isPrevented = (key: string, isCtrl = false) =>
      page.getByRole('textbox').evaluate(
        (textarea: HTMLTextAreaElement, { isCtrl, key }) => {
          textarea.focus();
          textarea.setSelectionRange(6, 6);

          const event = new KeyboardEvent('keydown', {
            bubbles: true,
            cancelable: true,
            ctrlKey: isCtrl,
            key,
          });

          textarea.dispatchEvent(event);

          return event.defaultPrevented;
        },
        { isCtrl, key },
      );

    expect(await isPrevented('Backspace', true)).toBe(false);
    expect(await isPrevented('Backspace')).toBe(true);

    // Restored for the rest.
    await setProperty(host, 'value', 'a @Ann b');

    await setProperty(host, 'tokens', [
      { start: 2, text: '@Ann', value: 'u1' },
    ]);

    // Not next to a token.
    expect(await isPrevented('Delete')).toBe(false);
    expect(await isPrevented('ArrowRight')).toBe(false);
    expect(await isPrevented('Enter')).toBe(false);

    // A selection is the textarea's to delete.
    expect(
      await page
        .getByRole('textbox')
        .evaluate((textarea: HTMLTextAreaElement) => {
          textarea.setSelectionRange(1, 6);

          const event = new KeyboardEvent('keydown', {
            bubbles: true,
            cancelable: true,
            key: 'Backspace',
          });

          textarea.dispatchEvent(event);

          return event.defaultPrevented;
        }),
    ).toBe(false);
  },
);

test(
  'steps over tokens the other way in a right-to-left page',
  { tag: '@miscellaneous' },
  async ({ render, page, setProperty }) => {
    await render(
      () =>
        html`<div dir="rtl">
          <slab-token-field label="Label" value="@Ann b"></slab-token-field>
        </div>`,
    );

    const host = page.locator('slab-token-field');

    await setProperty(host, 'tokens', [
      { start: 0, text: '@Ann', value: 'u1' },
    ]);

    await host.evaluate<void, void, TokenField>((element) => {
      element.focus();
      element.setSelectionRange(0, 0);
    });

    await page.keyboard.press('ArrowLeft');

    expect(
      await host.evaluate((element: TokenField) => element.selectionStart),
    ).toBe(4);
  },
);

test(
  'positions its listbox by `placement`, `align` and `offset`',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-token-field
          label="Label"
          placement="top"
          align="end"
          offset="8"
        ></slab-token-field>`,
    );

    const listbox = page.locator('[part~="listbox"]');

    await expect(listbox).toHaveCSS('bottom', '8px');
  },
);

test(
  'keeps a line break at the end in its copy of the text',
  { tag: '@miscellaneous' },
  async ({ render, page, setProperty }) => {
    await render(
      () => html`<slab-token-field label="Label"></slab-token-field>`,
    );

    const host = page.locator('slab-token-field');
    const highlights = page.getByTestId('highlights');

    await setProperty(host, 'value', 'One\n');

    const [textarea, copy] = await Promise.all([
      page.getByRole('textbox').evaluate((element) => element.scrollHeight),
      highlights.evaluate((element) => element.scrollHeight),
    ]);

    expect(copy).toBe(textarea);
  },
);

test(
  'has "\\n" for its line breaks, as a native textarea does',
  { tag: '@miscellaneous' },
  async ({ render, page, setProperty }) => {
    await render(
      () => html`<slab-token-field label="Label" multiline></slab-token-field>`,
    );

    const host = page.locator('slab-token-field');

    await setProperty(host, 'value', 'One\r\nTwo\rThree');
    await expect(host).toHaveJSProperty('value', 'One\nTwo\nThree');
  },
);

test('is extensible', { tag: '@miscellaneous' }, async ({ render, page }) => {
  await render(() => html`<slab-token-field label="Label"></slab-token-field>`);

  await expect(page.locator('slab-token-field')).toBeExtensible();
});

test(
  'takes a `value` of `null` or `undefined` as empty',
  { tag: '@miscellaneous' },
  async ({ setProperty, render, page }) => {
    await render(
      () =>
        html`<slab-token-field label="Label" value="one"></slab-token-field>`,
    );

    const host = page.locator('slab-token-field');

    await setProperty(host, 'value', null);
    await expect(host).toHaveJSProperty('value', '');
    await setProperty(host, 'value', undefined);
    await expect(host).toHaveJSProperty('value', '');
  },
);
