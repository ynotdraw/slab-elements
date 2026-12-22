import { html } from 'lit';
import { expect, test } from './playwright/test.js';

test(
  'clicks the button it is in when its keys are pressed',
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<button type="button">
          Save
          <slab-keyboard-shortcut keys="Control+S"></slab-keyboard-shortcut>
        </button>`,
    );

    const shortcut = page.locator('slab-keyboard-shortcut');

    await expect(shortcut).toDispatchEvents(
      () => page.keyboard.press('Control+S'),
      [{ type: 'shortcut', bubbles: true, cancelable: true, composed: true }],
    );

    await expect(page.getByRole('button')).toDispatchEvents(
      () => page.keyboard.press('Control+S'),
      [{ type: 'click', bubbles: true, cancelable: true, composed: true }],
    );

    // Without Control, or with another modifier too, it's another shortcut.
    await expect(shortcut).not.toDispatchEvents(async () => {
      await page.keyboard.press('s');
      await page.keyboard.press('Control+Shift+S');
      await page.keyboard.press('Control+A');
    }, [{ type: 'shortcut' }]);
  },
);

test(
  'cancels the browser’s own shortcut for its keys',
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<button type="button">
          Save
          <slab-keyboard-shortcut keys="Control+S"></slab-keyboard-shortcut>
        </button>`,
    );

    const isDefaultPrevented = await page.evaluate(() => {
      const event = new KeyboardEvent('keydown', {
        bubbles: true,
        cancelable: true,
        ctrlKey: true,
        key: 's',
      });

      document.body.dispatchEvent(event);
      return event.defaultPrevented;
    });

    expect(isDefaultPrevented).toBe(true);
  },
);

test(
  'reads Mod as Control on platforms other than Apple’s',
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await page.addInitScript(() => {
      Object.defineProperty(Navigator.prototype, 'userAgentData', {
        get: () => ({ platform: 'Linux' }),
      });
    });

    await render(
      () =>
        html`<button type="button">
          Open <slab-keyboard-shortcut keys="Mod+K"></slab-keyboard-shortcut>
        </button>`,
    );

    const shortcut = page.locator('slab-keyboard-shortcut');

    await expect(shortcut).toDispatchEvents(
      () => page.keyboard.press('Control+K'),
      [{ type: 'shortcut', bubbles: true, cancelable: true, composed: true }],
    );

    await expect(shortcut).not.toDispatchEvents(
      () => page.keyboard.press('Meta+K'),
      [{ type: 'shortcut' }],
    );
  },
);

test(
  'reads Mod as Meta on Apple’s platforms',
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await page.addInitScript(() => {
      Object.defineProperties(Navigator.prototype, {
        platform: { get: () => 'MacIntel' },
        userAgentData: { get: () => undefined },
      });
    });

    await render(
      () =>
        html`<button type="button">
          Open <slab-keyboard-shortcut keys="Mod+K"></slab-keyboard-shortcut>
        </button>`,
    );

    const shortcut = page.locator('slab-keyboard-shortcut');

    await expect(shortcut).toDispatchEvents(
      () => page.keyboard.press('Meta+K'),
      [{ type: 'shortcut', bubbles: true, cancelable: true, composed: true }],
    );

    await expect(shortcut).not.toDispatchEvents(
      () => page.keyboard.press('Control+K'),
      [{ type: 'shortcut' }],
    );
  },
);

test(
  'runs any of its shortcuts, matching a letter in either case',
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<button type="button">
          Find
          <slab-keyboard-shortcut
            keys="control+f  F3 Shift+Alt+G"
          ></slab-keyboard-shortcut>
        </button>`,
    );

    await expect(
      page.locator('slab-keyboard-shortcut'),
    ).toDispatchEvents(async () => {
      await page.keyboard.press('Control+F');
      await page.keyboard.press('F3');
      await page.keyboard.press('Shift+Alt+KeyG');
    }, [
      { type: 'shortcut', bubbles: true, cancelable: true, composed: true },
      { type: 'shortcut', bubbles: true, cancelable: true, composed: true },
      { type: 'shortcut', bubbles: true, cancelable: true, composed: true },
    ]);
  },
);

test(
  'leaves Shift alone for a symbol unless it names Shift',
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<button type="button" id="help">Help</button>
          <slab-keyboard-shortcut for="help" keys="?"></slab-keyboard-shortcut>

          <button type="button" id="zoom">Zoom</button>
          <slab-keyboard-shortcut
            for="zoom"
            keys="Control++ Shift+Space"
          ></slab-keyboard-shortcut>`,
    );

    const help = page.locator('slab-keyboard-shortcut').first();
    const zoom = page.locator('slab-keyboard-shortcut').last();

    // "?" is Shift+/ on a US keyboard.
    await expect(help).toDispatchEvents(
      () => page.keyboard.press('Shift+Slash'),
      [{ type: 'shortcut', bubbles: true, cancelable: true, composed: true }],
    );

    await expect(zoom).toDispatchEvents(async () => {
      await page.keyboard.press('Control+Shift+Equal');
      await page.keyboard.press('Shift+Space');
    }, [
      { type: 'shortcut', bubbles: true, cancelable: true, composed: true },
      { type: 'shortcut', bubbles: true, cancelable: true, composed: true },
    ]);

    // Shift named, so Space alone isn't it.
    await expect(zoom).not.toDispatchEvents(
      () => page.keyboard.press('Space'),
      [{ type: 'shortcut' }],
    );
  },
);

test(
  'matches a letter or digit by its key when the character typed is another',
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<button type="button">
          Copy
          <slab-keyboard-shortcut keys="Alt+C Alt+1"></slab-keyboard-shortcut>
        </button>`,
    );

    const shortcut = page.locator('slab-keyboard-shortcut');

    // Alt+C on a Mac types "ç", and Alt+1 types "¡".
    await expect(shortcut).toDispatchEvents(
      () =>
        page.evaluate(() => {
          document.body.dispatchEvent(
            new KeyboardEvent('keydown', {
              altKey: true,
              bubbles: true,
              cancelable: true,
              code: 'KeyC',
              key: 'ç',
            }),
          );

          document.body.dispatchEvent(
            new KeyboardEvent('keydown', {
              altKey: true,
              bubbles: true,
              cancelable: true,
              code: 'Digit1',
              key: '¡',
            }),
          );
        }),
      [
        { type: 'shortcut', bubbles: true, cancelable: true, composed: true },
        { type: 'shortcut', bubbles: true, cancelable: true, composed: true },
      ],
    );

    // A layout that types another letter there, such as Dvorak's "j", is
    // matched by the letter.
    await expect(shortcut).not.toDispatchEvents(
      () =>
        page.evaluate(() => {
          document.body.dispatchEvent(
            new KeyboardEvent('keydown', {
              altKey: true,
              bubbles: true,
              cancelable: true,
              code: 'KeyC',
              key: 'j',
            }),
          );

          document.body.dispatchEvent(
            new KeyboardEvent('keydown', {
              altKey: true,
              bubbles: true,
              cancelable: true,
              code: 'KeyX',
              key: 'ç',
            }),
          );
        }),
      [{ type: 'shortcut' }],
    );
  },
);

test(
  'focuses a field it is for rather than clicking it',
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<input aria-label="Search" id="search" type="search" />
          <slab-keyboard-shortcut
            for="search"
            keys="/"
          ></slab-keyboard-shortcut>

          <slab-text-field id="name" label="Name"></slab-text-field>
          <slab-keyboard-shortcut for="name" keys="n"></slab-keyboard-shortcut>

          <button type="button">Outside</button>`,
    );

    await page.getByRole('button').focus();
    await page.keyboard.press('/');
    await expect(page.getByRole('searchbox')).toBeFocused();

    // Typed, since it's a key without Control, Alt or Meta in a field.
    await page.keyboard.press('n');
    await expect(page.getByRole('searchbox')).toHaveValue('n');
    await expect(page.getByRole('searchbox')).toBeFocused();

    await page.getByRole('button').focus();
    await page.keyboard.press('n');
    await expect(page.getByRole('textbox', { name: 'Name' })).toBeFocused();
    await expect(page.getByRole('textbox', { name: 'Name' })).toHaveValue('');
  },
);

test(
  'runs a shortcut with Control, Alt or Meta while the user types',
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<textarea aria-label="Notes"></textarea>
          <div contenteditable="true" aria-label="Draft" role="textbox"></div>
          <slab-keyboard-shortcut keys="Control+B b"></slab-keyboard-shortcut>`,
    );

    const shortcut = page.locator('slab-keyboard-shortcut');

    await page.getByRole('textbox', { name: 'Notes' }).focus();

    await expect(shortcut).toDispatchEvents(
      () => page.keyboard.press('Control+B'),
      [{ type: 'shortcut', bubbles: true, cancelable: true, composed: true }],
    );

    await expect(shortcut).not.toDispatchEvents(
      () => page.keyboard.press('b'),
      [{ type: 'shortcut' }],
    );

    await page.getByRole('textbox', { name: 'Draft' }).focus();

    await expect(shortcut).not.toDispatchEvents(
      () => page.keyboard.press('b'),
      [{ type: 'shortcut' }],
    );
  },
);

test(
  'runs a key without modifiers in a checkbox, which takes no typing',
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<input aria-label="Done" type="checkbox" />
          <slab-keyboard-shortcut keys="b"></slab-keyboard-shortcut>`,
    );

    await page.getByRole('checkbox').focus();

    await expect(page.locator('slab-keyboard-shortcut')).toDispatchEvents(
      () => page.keyboard.press('b'),
      [{ type: 'shortcut', bubbles: true, cancelable: true, composed: true }],
    );
  },
);

test(
  'does nothing more when "shortcut" is canceled',
  { tag: '@keyboard' },
  async ({ addEventListener, render, page }) => {
    await render(
      () =>
        html`<button type="button">
          Save
          <slab-keyboard-shortcut keys="Control+S"></slab-keyboard-shortcut>
        </button>`,
    );

    await addEventListener(page.locator('slab-keyboard-shortcut'), 'shortcut', {
      preventDefault: true,
    });

    await expect(page.getByRole('button')).not.toDispatchEvents(
      () => page.keyboard.press('Control+S'),
      [{ type: 'click' }],
    );
  },
);

test(
  'does nothing while it or its control is disabled',
  { tag: '@keyboard' },
  async ({ removeAttribute, render, setAttribute, page }) => {
    await render(
      () =>
        html`<button type="button" disabled>
            Save
            <slab-keyboard-shortcut keys="Control+S"></slab-keyboard-shortcut>
          </button>

          <slab-listbox label="Commands">
            <slab-option disabled>
              Copy
              <slab-keyboard-shortcut keys="Control+C"></slab-keyboard-shortcut>
            </slab-option>
          </slab-listbox>`,
    );

    const shortcuts = page.locator('slab-keyboard-shortcut');

    await expect(shortcuts.first()).not.toDispatchEvents(
      () => page.keyboard.press('Control+S'),
      [{ type: 'shortcut' }],
    );

    await expect(shortcuts.last()).not.toDispatchEvents(
      () => page.keyboard.press('Control+C'),
      [{ type: 'shortcut' }],
    );

    await removeAttribute(page.getByRole('button'), 'disabled');
    await setAttribute(shortcuts.first(), 'disabled', '');

    await expect(shortcuts.first()).not.toDispatchEvents(
      () => page.keyboard.press('Control+S'),
      [{ type: 'shortcut' }],
    );
  },
);

test(
  'does nothing for a key that repeats, or one an input method is composing',
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<button type="button">
          Save
          <slab-keyboard-shortcut keys="Control+S"></slab-keyboard-shortcut>
        </button>`,
    );

    await expect(page.locator('slab-keyboard-shortcut')).not.toDispatchEvents(
      () =>
        page.evaluate(() => {
          document.body.dispatchEvent(
            new KeyboardEvent('keydown', {
              bubbles: true,
              cancelable: true,
              ctrlKey: true,
              key: 's',
              repeat: true,
            }),
          );

          document.body.dispatchEvent(
            new KeyboardEvent('keydown', {
              bubbles: true,
              cancelable: true,
              ctrlKey: true,
              isComposing: true,
              key: 's',
            }),
          );
        }),
      [{ type: 'shortcut' }],
    );
  },
);

test(
  'leaves a key something else has handled',
  { tag: '@keyboard' },
  async ({ addEventListener, render, page }) => {
    await render(
      () =>
        html`<button type="button" id="first">First</button>
          <slab-keyboard-shortcut
            for="first"
            keys="Control+J"
          ></slab-keyboard-shortcut>

          <button type="button" id="second">Second</button>
          <slab-keyboard-shortcut
            for="second"
            keys="Control+J"
          ></slab-keyboard-shortcut>`,
    );

    const shortcuts = page.locator('slab-keyboard-shortcut');

    // The first one connected runs, and the second sees the key handled.
    await expect(shortcuts.first()).toDispatchEvents(
      () => page.keyboard.press('Control+J'),
      [{ type: 'shortcut', bubbles: true, cancelable: true, composed: true }],
    );

    await expect(shortcuts.last()).not.toDispatchEvents(
      () => page.keyboard.press('Control+J'),
      [{ type: 'shortcut' }],
    );

    await addEventListener(page.locator('body'), 'keydown', {
      preventDefault: true,
    });

    await expect(shortcuts.first()).not.toDispatchEvents(
      () => page.keyboard.press('Control+J'),
      [{ type: 'shortcut' }],
    );
  },
);

test(
  'runs only shortcuts inside a modal while one is open',
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<button type="button">
            Outside
            <slab-keyboard-shortcut keys="Control+O"></slab-keyboard-shortcut>
          </button>

          <slab-dialog label="Label" modal open>
            <button type="button">
              Inside
              <slab-keyboard-shortcut keys="Control+I"></slab-keyboard-shortcut>
            </button>
          </slab-dialog>`,
    );

    const outside = page.locator('slab-keyboard-shortcut').first();
    const inside = page.locator('slab-keyboard-shortcut').last();

    await page.getByRole('button', { name: 'Inside' }).focus();

    await expect(outside).not.toDispatchEvents(
      () => page.keyboard.press('Control+O'),
      [{ type: 'shortcut' }],
    );

    await expect(inside).toDispatchEvents(
      () => page.keyboard.press('Control+I'),
      [{ type: 'shortcut', bubbles: true, cancelable: true, composed: true }],
    );
  },
);

test(
  'sends "shortcut" without a control to press',
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<dl>
          <dt>Next</dt>
          <dd><slab-keyboard-shortcut keys="j"></slab-keyboard-shortcut></dd>
        </dl>`,
    );

    await expect(page.locator('slab-keyboard-shortcut')).toHaveJSProperty(
      'control',
      null,
    );

    await expect(page.locator('slab-keyboard-shortcut')).toDispatchEvents(
      () => page.keyboard.press('j'),
      [{ type: 'shortcut', bubbles: true, cancelable: true, composed: true }],
    );
  },
);

test(
  'runs its Option in a Command Palette that is open, closing it',
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-command-palette label="Commands" modal open>
          <slab-option value="new">
            New file
            <slab-keyboard-shortcut keys="Control+N"></slab-keyboard-shortcut>
          </slab-option>
          <slab-option id="open" value="open">
            Open file
            <slab-keyboard-shortcut keys="Control+O"></slab-keyboard-shortcut>
          </slab-option>
        </slab-command-palette>`,
    );

    const palette = page.locator('slab-command-palette');

    await expect(palette).toDispatchEvents(
      () => page.keyboard.press('Control+O'),
      [
        {
          type: 'run',
          bubbles: true,
          cancelable: false,
          composed: true,
          target: 'open',
        },
        { type: 'close', bubbles: false, cancelable: false, composed: false },
      ],
    );

    await expect(palette).toHaveJSProperty('open', false);
    await expect(palette).toHaveJSProperty('returnValue', 'open');
  },
);

test(
  'runs its Option in a Command Palette that is closed, without opening or closing it',
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-command-palette label="Commands">
          <slab-option id="new" value="new">
            New file
            <slab-keyboard-shortcut keys="Control+N"></slab-keyboard-shortcut>
          </slab-option>
          <slab-option disabled value="open">
            Open file
            <slab-keyboard-shortcut keys="Control+O"></slab-keyboard-shortcut>
          </slab-option>
          <span slot="empty">
            No commands
            <slab-keyboard-shortcut keys="Control+E"></slab-keyboard-shortcut>
          </span>
        </slab-command-palette>`,
    );

    const palette = page.locator('slab-command-palette');

    await expect(palette).toDispatchEvents(
      () => page.keyboard.press('Control+N'),
      [
        {
          type: 'run',
          bubbles: true,
          cancelable: false,
          composed: true,
          target: 'new',
        },
      ],
    );

    // It stays closed and sends no "close", as a native dialog never does
    // while it's closed.
    await expect(palette).not.toDispatchEvents(
      () => page.keyboard.press('Control+N'),
      [{ type: 'close' }, { type: 'toggle' }],
    );

    await expect(palette).toHaveJSProperty('open', false);
    await expect(palette).toHaveJSProperty('returnValue', '');

    // A disabled Option, or a shortcut that isn't in an Option, isn't run.
    await expect(palette).not.toDispatchEvents(async () => {
      await page.keyboard.press('Control+O');
      await page.keyboard.press('Control+E');
    }, [{ type: 'run' }]);
  },
);

test(
  'runs a shown shortcut rather than a hidden one with the same keys',
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<div hidden>
            <button type="button">
              Hidden
              <slab-keyboard-shortcut keys="Control+J"></slab-keyboard-shortcut>
            </button>
          </div>

          <button type="button">
            Shown
            <slab-keyboard-shortcut keys="Control+J"></slab-keyboard-shortcut>
          </button>`,
    );

    const hidden = page.locator('slab-keyboard-shortcut').first();
    const shown = page.locator('slab-keyboard-shortcut').last();

    await expect(shown).toDispatchEvents(
      () => page.keyboard.press('Control+J'),
      [{ type: 'shortcut', bubbles: true, cancelable: true, composed: true }],
    );

    await expect(hidden).not.toDispatchEvents(
      () => page.keyboard.press('Control+J'),
      [{ type: 'shortcut' }],
    );

    // With no shown one, the hidden one runs.
    await shown.evaluate((element) => {
      element.remove();
    });

    await expect(hidden).toDispatchEvents(
      () => page.keyboard.press('Control+J'),
      [{ type: 'shortcut', bubbles: true, cancelable: true, composed: true }],
    );
  },
);
