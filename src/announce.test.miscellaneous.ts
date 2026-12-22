import { expect, test } from './playwright/test.js';
import { viteUrl } from './playwright/constants.js';

// In a variable rather than written inline: TypeScript resolves a literal
// specifier as a module, and this is a path the dev server serves rather than
// one TypeScript can resolve.
const announcePath = '/src/announce.ts';

type Announce = (
  message: string,
  options?: { priority?: 'high' | 'normal'; source?: Element },
) => void;

test(
  'announces through `ariaNotify()` on its source, with its priority',
  { tag: '@miscellaneous' },
  async ({ page }) => {
    await page.goto(viteUrl);

    const calls = await page.evaluate(async (path) => {
      const { announce } = (await import(path)) as { announce: Announce };

      const calls: unknown[][] = [];
      const source = document.createElement('span');

      // A stand-in, since not every browser has one, and a real one can't be
      // listened to.
      Object.defineProperty(Element.prototype, 'ariaNotify', {
        configurable: true,
        value(this: Element, ...parameters: unknown[]) {
          calls.push([this === source, ...parameters]);
        },
      });

      announce('Saved', { source });
      announce('Could not save', { priority: 'high', source });

      return calls;
    }, announcePath);

    expect(calls).toStrictEqual([
      [true, 'Saved', { priority: 'normal' }],
      [true, 'Could not save', { priority: 'high' }],
    ]);
  },
);

test(
  'announces through `ariaNotify()` on the document without a source, even with something focused',
  { tag: '@miscellaneous' },
  async ({ page }) => {
    await page.goto(viteUrl);

    const calls = await page.evaluate(async (path) => {
      const { announce } = (await import(path)) as { announce: Announce };

      const calls: unknown[][] = [];
      const button = document.createElement('button');

      document.body.append(button);
      button.focus();

      for (const prototype of [Element.prototype, Document.prototype]) {
        Object.defineProperty(prototype, 'ariaNotify', {
          configurable: true,
          value(this: Document | Element, ...parameters: unknown[]) {
            calls.push([this === document, ...parameters]);
          },
        });
      }

      announce('Saved');

      return calls;
    }, announcePath);

    expect(calls).toStrictEqual([[true, 'Saved', { priority: 'normal' }]]);
  },
);

test(
  'announces assertively in a live region where there is no `ariaNotify()`',
  { tag: '@miscellaneous' },
  async ({ page }) => {
    await page.goto(viteUrl);

    await page.evaluate(async (path) => {
      const { announce } = (await import(path)) as { announce: Announce };

      Reflect.deleteProperty(Element.prototype, 'ariaNotify');
      Reflect.deleteProperty(Document.prototype, 'ariaNotify');

      announce('Saved');
      announce('Could not save', { priority: 'high' });
    }, announcePath);

    await expect(
      page.locator('body > [data-slab-announcer="polite"]'),
    ).toHaveText('Saved');

    await expect(
      page.locator('body > [data-slab-announcer="assertive"]'),
    ).toHaveText('Could not save');
  },
);

test(
  'announces from inside the modal dialog that has focus, without a source',
  { tag: '@miscellaneous' },
  async ({ page }) => {
    await page.goto(viteUrl);

    await page.evaluate(async (path) => {
      const { announce } = (await import(path)) as { announce: Announce };

      Reflect.deleteProperty(Element.prototype, 'ariaNotify');
      Reflect.deleteProperty(Document.prototype, 'ariaNotify');

      // A dialog in one shadow root, and the focused button in another inside
      // it, the way a Dialog's content can be.
      const outer = document.createElement('div');
      const dialog = document.createElement('dialog');
      const inner = document.createElement('div');
      const button = document.createElement('button');

      dialog.dataset.test = 'dialog';
      inner.attachShadow({ mode: 'open' }).append(button);
      dialog.append(inner);
      outer.attachShadow({ mode: 'open' }).append(dialog);
      document.body.append(outer);
      dialog.showModal();
      button.focus();

      announce('Saved');
    }, announcePath);

    // Everything outside a modal dialog is inert, and isn't announced.
    await expect(
      page.locator('[data-test="dialog"] > [data-slab-announcer="polite"]'),
    ).toHaveText('Saved');

    await expect(page.locator('body > [data-slab-announcer]')).toHaveCount(0);
  },
);
