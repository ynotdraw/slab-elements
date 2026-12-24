import { html } from 'lit';
import { expect, test } from './playwright/test.js';

test('defines itself', { tag: '@miscellaneous' }, async ({ render, page }) => {
  await render(() => html`<slab-keyboard-shortcut></slab-keyboard-shortcut>`);

  await expect(
    page.locator('slab-keyboard-shortcut'),
  ).toBeInTheCustomElementRegistry('slab-keyboard-shortcut');
});

test(
  'shows its first shortcut the way Windows and Linux write it',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await page.addInitScript(() => {
      Object.defineProperty(Navigator.prototype, 'userAgentData', {
        get: () => ({ platform: 'Linux' }),
      });
    });

    await render(
      () =>
        html`<slab-keyboard-shortcut
            keys="Mod+Shift+p Control+P"
          ></slab-keyboard-shortcut>
          <slab-keyboard-shortcut keys="Meta+ArrowUp"></slab-keyboard-shortcut>
          <slab-keyboard-shortcut keys="Space"></slab-keyboard-shortcut>`,
    );

    const shortcuts = page.locator('slab-keyboard-shortcut');

    await expect(shortcuts.nth(0).locator('[part="key"]')).toHaveText([
      'Ctrl',
      'Shift',
      'P',
    ]);

    await expect(shortcuts.nth(0).locator('[part="separator"]')).toHaveText([
      '+',
      '+',
    ]);

    await expect(shortcuts.nth(0).locator('[part="keys"]')).toHaveText(
      'Ctrl+Shift+P',
    );

    await expect(shortcuts.nth(1).locator('[part="keys"]')).toHaveText(
      'Meta+↑',
    );

    await expect(shortcuts.nth(2).locator('[part="keys"]')).toHaveText('Space');
  },
);

test(
  'shows Meta as Win on Windows',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await page.addInitScript(() => {
      Object.defineProperty(Navigator.prototype, 'userAgentData', {
        get: () => ({ platform: 'Windows' }),
      });
    });

    await render(
      () =>
        html`<slab-keyboard-shortcut
          keys="Meta+Escape"
        ></slab-keyboard-shortcut>`,
    );

    await expect(page.locator('[part="keys"]')).toHaveText('Win+Esc');
  },
);

test(
  'shows its first shortcut the way Apple writes it',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await page.addInitScript(() => {
      Object.defineProperty(Navigator.prototype, 'userAgentData', {
        get: () => ({ platform: 'macOS' }),
      });
    });

    await render(
      () =>
        html`<slab-keyboard-shortcut
            keys="Shift+Mod+Alt+Control+k"
          ></slab-keyboard-shortcut>
          <slab-keyboard-shortcut keys="Mod+Enter"></slab-keyboard-shortcut>`,
    );

    const shortcuts = page.locator('slab-keyboard-shortcut');

    // In Apple's order, whatever order they're written in, and without "+".
    await expect(shortcuts.nth(0).locator('[part="key"]')).toHaveText([
      '⌃',
      '⌥',
      '⇧',
      '⌘',
      'K',
    ]);

    await expect(shortcuts.nth(0).locator('[part="separator"]')).toHaveCount(0);
    await expect(shortcuts.nth(1).locator('[part="keys"]')).toHaveText('⌘↩');
  },
);

test(
  'shows what is slotted in place of the keys',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-keyboard-shortcut keys="Control+K"
          >Press Ctrl and K</slab-keyboard-shortcut
        >`,
    );

    await expect(page.locator('[part="key"]').first()).toBeHidden();
    await expect(page.getByText('Press Ctrl and K')).toBeVisible();
  },
);

test(
  'shows the keys in the language registered for the page',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await page.addInitScript(() => {
      Object.defineProperty(Navigator.prototype, 'userAgentData', {
        get: () => ({ platform: 'Linux' }),
      });
    });

    await render(
      () =>
        html`<div lang="de">
          <slab-keyboard-shortcut keys="Control+K"></slab-keyboard-shortcut>
        </div>`,
    );

    await page.evaluate(async (path) => {
      const { registerStrings } = (await import(path)) as {
        registerStrings: (lang: string, strings: object) => void;
      };

      registerStrings('de', {
        keyboardShortcutKey: (key: string) =>
          key === 'Control' ? 'Strg' : key,
      });
    }, '/src/strings.ts');

    await expect(page.locator('[part="keys"]')).toHaveText('Strg+K');
  },
);

test(
  'leaves out a shortcut with a modifier it doesn’t know',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<button type="button">
          Save
          <slab-keyboard-shortcut
            keys="Hyper+S Control+S"
          ></slab-keyboard-shortcut>
        </button>`,
    );

    await expect(page.locator('[part="keys"]')).toHaveText('Ctrl+S');

    await expect(page.getByRole('button')).toHaveAttribute(
      'aria-keyshortcuts',
      'Control+S',
    );
  },
);

test(
  'gives the control it is in its keys as aria-keyshortcuts',
  { tag: '@miscellaneous' },
  async ({ render, setAttribute, page }) => {
    await page.addInitScript(() => {
      Object.defineProperty(Navigator.prototype, 'userAgentData', {
        get: () => ({ platform: 'macOS' }),
      });
    });

    await render(
      () =>
        html`<button type="button">
          Find
          <slab-keyboard-shortcut
            keys="Mod+F Shift+Space"
          ></slab-keyboard-shortcut>
        </button>`,
    );

    const button = page.getByRole('button');
    const shortcut = page.locator('slab-keyboard-shortcut');

    await expect(shortcut).toHaveJSProperty('control.localName', 'button');

    // "Mod" as what it is here, and modifiers in a consistent order.
    await expect(button).toHaveAttribute(
      'aria-keyshortcuts',
      'Meta+F Shift+Space',
    );

    await setAttribute(shortcut, 'keys', 'Mod+G');
    await expect(button).toHaveAttribute('aria-keyshortcuts', 'Meta+G');

    await setAttribute(shortcut, 'keys', '');
    await expect(button).not.toHaveAttribute('aria-keyshortcuts');
  },
);

test(
  'gives the control `for` names its keys, alongside any it has',
  { tag: '@miscellaneous' },
  async ({ render, setAttribute, page }) => {
    await render(
      () =>
        html`<button type="button" id="save" aria-keyshortcuts="F2 Control+S">
            Save
          </button>
          <button type="button" id="open">Open</button>
          <slab-keyboard-shortcut
            for="save"
            keys="Control+S Alt+S"
          ></slab-keyboard-shortcut>`,
    );

    const save = page.getByRole('button', { name: 'Save' });
    const open = page.getByRole('button', { name: 'Open' });
    const shortcut = page.locator('slab-keyboard-shortcut');

    await expect(shortcut).toHaveJSProperty('control.id', 'save');

    await expect(save).toHaveAttribute(
      'aria-keyshortcuts',
      'F2 Control+S Alt+S',
    );

    // The ones it added go, and the ones the button had stay.
    await setAttribute(shortcut, 'for', 'open');
    await expect(save).toHaveAttribute('aria-keyshortcuts', 'F2 Control+S');
    await expect(open).toHaveAttribute('aria-keyshortcuts', 'Control+S Alt+S');

    await setAttribute(shortcut, 'for', 'nothing');
    await expect(shortcut).toHaveJSProperty('control', null);
    await expect(open).not.toHaveAttribute('aria-keyshortcuts');
  },
);

test(
  'takes its keys off its control when it is disabled or removed',
  { tag: '@miscellaneous' },
  async ({ removeAttribute, render, setAttribute, page }) => {
    await render(
      () =>
        html`<button type="button" id="save">Save</button>
          <slab-keyboard-shortcut
            for="save"
            keys="Control+S"
          ></slab-keyboard-shortcut>`,
    );

    const button = page.getByRole('button');
    const shortcut = page.locator('slab-keyboard-shortcut');

    await setAttribute(shortcut, 'disabled', '');
    await expect(button).not.toHaveAttribute('aria-keyshortcuts');

    await removeAttribute(shortcut, 'disabled');
    await expect(button).toHaveAttribute('aria-keyshortcuts', 'Control+S');

    await shortcut.evaluate((element) => {
      element.remove();
    });

    await expect(button).not.toHaveAttribute('aria-keyshortcuts');

    // Taken off by someone else first, it's left off.
    await page.evaluate(() => {
      const shortcut = document.createElement('slab-keyboard-shortcut');
      shortcut.htmlFor = 'save';
      shortcut.keys = 'Control+S';
      document.body.append(shortcut);
    });

    await expect(button).toHaveAttribute('aria-keyshortcuts', 'Control+S');
    await removeAttribute(button, 'aria-keyshortcuts');

    await page.locator('slab-keyboard-shortcut').evaluate((element) => {
      element.remove();
    });

    await expect(button).not.toHaveAttribute('aria-keyshortcuts');
  },
);

test(
  'has no control outside a document or shadow root',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(() => html`<slab-keyboard-shortcut></slab-keyboard-shortcut>`);

    const control = await page.evaluate(() => {
      const shortcut = document.createElement('slab-keyboard-shortcut');
      shortcut.htmlFor = 'save';

      return shortcut.control;
    });

    expect(control).toBeNull();
  },
);

test(
  'finds the control `for` names in its own shadow root',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    // Rendered first so it's defined.
    await render(
      () => html`<div><slab-keyboard-shortcut></slab-keyboard-shortcut></div>`,
    );

    const keys = await page.locator('div').evaluate(async (host) => {
      const root = host.attachShadow({ mode: 'open' });

      root.innerHTML = `<button id="save" type="button">Save</button>
        <slab-keyboard-shortcut for="save" keys="Control+S"></slab-keyboard-shortcut>`;

      const shortcut = root.querySelector('slab-keyboard-shortcut');
      await shortcut?.updateComplete;

      return shortcut?.control?.getAttribute('aria-keyshortcuts');
    });

    expect(keys).toBe('Control+S');
  },
);

test(
  'takes a `keys` of `null` or `undefined` as empty',
  { tag: '@miscellaneous' },
  async ({ setProperty, render, page }) => {
    await render(
      () =>
        html`<slab-keyboard-shortcut
          keys="Control+P"
        ></slab-keyboard-shortcut>`,
    );

    const host = page.locator('slab-keyboard-shortcut');

    await setProperty(host, 'keys', null);
    await expect(host.locator('[part="key"]')).toHaveCount(0);
    await setProperty(host, 'keys', undefined);
    await expect(host.locator('[part="key"]')).toHaveCount(0);
  },
);
