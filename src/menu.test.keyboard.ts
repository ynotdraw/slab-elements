import { html } from 'lit';
import { expect, test } from './playwright/test.js';
import type Menu from './menu.js';

const isActive = (locator: import('@playwright/test').Locator) => {
  return locator.evaluate((element) => element.matches(':state(active)'));
};

test(
  'opens at the first Menu Item via Enter, Space and ArrowDown on its anchor',
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-menu label="Label">
          <button slot="anchor">Anchor</button>
          <slab-menu-item>One</slab-menu-item>
          <slab-menu-item>Two</slab-menu-item>
        </slab-menu>`,
    );

    const host = page.locator('slab-menu');
    const menu = page.getByRole('menu');
    const anchor = page.getByRole('button');
    const items = page.getByRole('menuitem');

    for (const key of ['Enter', 'Space', 'ArrowDown']) {
      await test.step(key, async () => {
        await anchor.focus();
        await page.keyboard.press(key);

        await expect(host).toHaveJSProperty('open', true);
        await expect(anchor).toHaveAttribute('aria-expanded', 'true');
        await expect(menu).toBeFocused();
        await expect.poll(() => isActive(items.nth(0))).toBe(true);

        await page.keyboard.press('Escape');
        await expect(host).toHaveJSProperty('open', false);
        await expect(anchor).toHaveAttribute('aria-expanded', 'false');
        await expect(anchor).toBeFocused();
      });
    }
  },
);

test(
  'opens at the last Menu Item via ArrowUp on its anchor',
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-menu label="Label">
          <button slot="anchor">Anchor</button>
          <slab-menu-item>One</slab-menu-item>
          <slab-menu-item>Two</slab-menu-item>
        </slab-menu>`,
    );

    await page.getByRole('button').focus();
    await page.keyboard.press('ArrowUp');

    await expect(page.getByRole('menu')).toBeFocused();

    await expect
      .poll(() => isActive(page.getByRole('menuitem').nth(1)))
      .toBe(true);
  },
);

test(
  'leaves modified keys on its anchor alone',
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-menu label="Label">
          <button slot="anchor">Anchor</button>
          <slab-menu-item>One</slab-menu-item>
        </slab-menu>`,
    );

    await page.getByRole('button').focus();
    await page.keyboard.press('Alt+ArrowDown');
    await page.keyboard.press('a');

    await expect(page.locator('slab-menu')).toHaveJSProperty('open', false);
  },
);

test(
  'moves via ArrowDown and ArrowUp, wrapping and skipping disabled Menu Items',
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-menu label="Label" open>
          <button slot="anchor">Anchor</button>
          <slab-menu-item>One</slab-menu-item>
          <slab-menu-item disabled>Two</slab-menu-item>
          <slab-menu-item>Three</slab-menu-item>
        </slab-menu>`,
    );

    const items = page.getByRole('menuitem');

    await expect.poll(() => isActive(items.nth(0))).toBe(true);

    await page.keyboard.press('ArrowDown');
    await expect.poll(() => isActive(items.nth(2))).toBe(true);
    await expect.poll(() => isActive(items.nth(0))).toBe(false);

    await page.keyboard.press('ArrowDown');
    await expect.poll(() => isActive(items.nth(0))).toBe(true);

    await page.keyboard.press('ArrowUp');
    await expect.poll(() => isActive(items.nth(2))).toBe(true);

    await page.keyboard.press('ArrowUp');
    await expect.poll(() => isActive(items.nth(0))).toBe(true);
  },
);

test(
  'moves to the first and last Menu Items via Home and End',
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-menu label="Label" open>
          <button slot="anchor">Anchor</button>
          <slab-menu-item>One</slab-menu-item>
          <slab-menu-item>Two</slab-menu-item>
          <slab-menu-item>Three</slab-menu-item>
        </slab-menu>`,
    );

    const items = page.getByRole('menuitem');

    await page.keyboard.press('End');
    await expect.poll(() => isActive(items.nth(2))).toBe(true);

    await page.keyboard.press('Home');
    await expect.poll(() => isActive(items.nth(0))).toBe(true);
  },
);

test(
  'moves to a Menu Item via typeahead',
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-menu label="Label" open>
          <button slot="anchor">Anchor</button>
          <slab-menu-item>Open</slab-menu-item>
          <slab-menu-item>Save</slab-menu-item>
          <slab-menu-item>Save as</slab-menu-item>
        </slab-menu>`,
    );

    const host = page.locator('slab-menu');
    const items = page.getByRole('menuitem');

    await page.keyboard.press('s');
    await expect.poll(() => isActive(items.nth(1))).toBe(true);

    // Space is part of what's typed rather than clicking the Menu Item.
    await page.keyboard.type('ave a');
    await expect.poll(() => isActive(items.nth(2))).toBe(true);
    await expect(host).toHaveJSProperty('open', true);
  },
);

test(
  'clicks the active Menu Item and closes via Enter and Space',
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-menu label="Label">
          <button slot="anchor">Anchor</button>
          <slab-menu-item>One</slab-menu-item>
        </slab-menu>`,
    );

    const host = page.locator('slab-menu');
    const anchor = page.getByRole('button');

    // Not by role, since it's hidden once the menu closes.
    const item = page.locator('slab-menu-item');

    for (const key of ['Enter', 'Space']) {
      await test.step(key, async () => {
        await anchor.focus();
        await page.keyboard.press('ArrowDown');

        await expect(item).toDispatchEvents(
          () => page.keyboard.press(key),
          [{ type: 'click', bubbles: true, cancelable: true, composed: true }],
        );

        await expect(host).toHaveJSProperty('open', false);
        await expect(anchor).toBeFocused();
      });
    }
  },
);

test(
  'closes via Tab, and focus moves on from its anchor',
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-menu label="Label">
            <button slot="anchor">Anchor</button>
            <slab-menu-item>One</slab-menu-item>
          </slab-menu>

          <button>After</button>`,
    );

    await page.getByRole('button', { name: 'Anchor' }).focus();
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('Tab');

    await expect(page.locator('slab-menu')).toHaveJSProperty('open', false);
    await expect(page.getByRole('button', { name: 'After' })).toBeFocused();
  },
);

test(
  'leaves modified keys in the menu alone',
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-menu label="Label" open>
          <button slot="anchor">Anchor</button>
          <slab-menu-item>One</slab-menu-item>
          <slab-menu-item>Two</slab-menu-item>
        </slab-menu>`,
    );

    const items = page.getByRole('menuitem');

    await page.keyboard.press('Alt+ArrowDown');
    await page.keyboard.press('Control+t');

    await expect.poll(() => isActive(items.nth(0))).toBe(true);
    await expect(page.locator('slab-menu')).toHaveJSProperty('open', true);
  },
);

test(
  'does nothing via Enter when no Menu Item is active',
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-menu label="Label" open>
          <button slot="anchor">Anchor</button>
          <slab-menu-item disabled>One</slab-menu-item>
        </slab-menu>`,
    );

    await page.keyboard.press('Enter');
    await page.keyboard.press('Shift');

    await expect(page.locator('slab-menu')).toHaveJSProperty('open', true);
  },
);

test(
  'moves through the Menu Items in a Menu Group as through the rest',
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-menu label="Label">
          <button slot="anchor">Anchor</button>
          <slab-menu-item>One</slab-menu-item>
          <slab-menu-group label="Size">
            <slab-menu-item type="radio">Small</slab-menu-item>
            <slab-menu-item type="radio">Large</slab-menu-item>
          </slab-menu-group>
        </slab-menu>`,
    );

    const host = page.locator('slab-menu');
    const large = page.getByRole('menuitemradio', { name: 'Large' });

    await page.getByRole('button').focus();
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('ArrowDown');

    await expect.poll(() => isActive(large)).toBe(true);

    await page.keyboard.press('Enter');

    await expect(host).toHaveJSProperty('open', false);

    await expect(
      page.locator('slab-menu-item', { hasText: 'Large' }),
    ).toHaveAttribute('aria-checked', 'true');

    await page.keyboard.press('ArrowUp');
    await page.keyboard.press('s');

    await expect
      .poll(() => isActive(page.getByRole('menuitemradio', { name: 'Small' })))
      .toBe(true);
  },
);

test(
  'keeps up with Menu Items added to and removed from a Menu Group',
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-menu label="Label" open>
          <button slot="anchor">Anchor</button>
          <slab-menu-group label="Size">
            <slab-menu-item>One</slab-menu-item>
          </slab-menu-group>
        </slab-menu>`,
    );

    const host = page.locator('slab-menu');

    await page.getByRole('menu').focus();
    await page.keyboard.press('Home');
    await expect.poll(() => isActive(page.getByRole('menuitem'))).toBe(true);

    await page.locator('slab-menu-group').evaluate((group) => {
      group.querySelector('slab-menu-item')?.remove();

      const item = document.createElement('slab-menu-item');
      item.textContent = 'Two';
      group.append(item);
    });

    await expect
      .poll(() => {
        return host.evaluate((element: HTMLElement & { items: Element[] }) => {
          return element.items.map(({ textContent }) => textContent);
        });
      })
      .toStrictEqual(['Two']);

    // The removed Menu Item can't still be pointed at.
    expect(
      await page
        .getByRole('menu')
        .evaluate((menu) => menu.ariaActiveDescendantElement),
    ).toBeNull();

    // Somewhere other than its own Menu, which a group outside it is.
    await page.evaluate(() => {
      const group = document.createElement('slab-menu-group');
      group.label = 'Elsewhere';
      document.body.append(group);
      group.append(document.createElement('slab-menu-item'));
    });

    await expect
      .poll(() => {
        return host.evaluate(
          (element: HTMLElement & { items: Element[] }) => element.items.length,
        );
      })
      .toBe(1);
  },
);

test(
  'opens a submenu at its first Menu Item via ArrowRight, Enter and Space, and closes it via ArrowLeft and Escape',
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-menu label="Label">
          <button slot="anchor">Anchor</button>
          <slab-menu-item>One</slab-menu-item>
          <slab-menu label="Share">
            <slab-menu-item slot="anchor">Share</slab-menu-item>
            <slab-menu-item>Email</slab-menu-item>
            <slab-menu-item>Message</slab-menu-item>
          </slab-menu>
        </slab-menu>`,
    );

    const parent = page.getByRole('menu', { name: 'Label' });
    const submenu = page.getByRole('menu', { name: 'Share' });
    const trigger = page.getByRole('menuitem', { name: 'Share' });
    const host = page.locator('slab-menu slab-menu');

    await page.getByRole('button').focus();
    await page.keyboard.press('ArrowUp');
    await expect.poll(() => isActive(trigger)).toBe(true);

    for (const [open, close] of [
      ['ArrowRight', 'ArrowLeft'],
      ['Enter', 'Escape'],
      ['Space', 'ArrowLeft'],
    ] as const) {
      await test.step(`${open} and ${close}`, async () => {
        await page.keyboard.press(open);

        await expect(host).toHaveJSProperty('open', true);
        await expect(trigger).toHaveAttribute('aria-expanded', 'true');
        await expect(submenu).toBeFocused();

        await expect
          .poll(() => isActive(page.getByRole('menuitem', { name: 'Email' })))
          .toBe(true);

        // Its Menu Item stays the active one in the Menu it's in.
        await expect.poll(() => isActive(trigger)).toBe(true);

        await page.keyboard.press(close);

        await expect(host).toHaveJSProperty('open', false);
        await expect(trigger).toHaveAttribute('aria-expanded', 'false');

        await expect(page.locator('slab-menu').first()).toHaveJSProperty(
          'open',
          true,
        );

        await expect(parent).toBeFocused();
        await expect.poll(() => isActive(trigger)).toBe(true);
      });
    }
  },
);

test(
  'focuses an open submenu at its first Menu Item via ArrowRight',
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-menu label="Label">
          <button slot="anchor">Anchor</button>
          <slab-menu label="Share">
            <slab-menu-item slot="anchor">Share</slab-menu-item>
            <slab-menu-item>Email</slab-menu-item>
            <slab-menu-item>Message</slab-menu-item>
          </slab-menu>
        </slab-menu>`,
    );

    await page.getByRole('button').focus();
    await page.keyboard.press('ArrowDown');

    // As when it's been opened by the pointer resting on its Menu Item.
    await page
      .locator('slab-menu slab-menu')
      .evaluate<void, void, Menu>((element) => {
        element.privateShow(null);
      });

    await expect(page.getByRole('menu', { name: 'Label' })).toBeFocused();

    await page.keyboard.press('ArrowRight');

    await expect(page.getByRole('menu', { name: 'Share' })).toBeFocused();

    await expect
      .poll(() => isActive(page.getByRole('menuitem', { name: 'Email' })))
      .toBe(true);
  },
);

test(
  'moves through the Menu Items of a submenu without moving the Menu it is in',
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-menu label="Label">
          <button slot="anchor">Anchor</button>
          <slab-menu-item>One</slab-menu-item>
          <slab-menu label="Share">
            <slab-menu-item slot="anchor">Share</slab-menu-item>
            <slab-menu-item>Email</slab-menu-item>
            <slab-menu-item>Message</slab-menu-item>
          </slab-menu>
          <slab-menu-item>Three</slab-menu-item>
        </slab-menu>`,
    );

    const trigger = page.getByRole('menuitem', { name: 'Share' });

    await page.getByRole('button').focus();
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('ArrowDown');
    await expect.poll(() => isActive(trigger)).toBe(true);

    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('ArrowDown');

    await expect
      .poll(() => isActive(page.getByRole('menuitem', { name: 'Message' })))
      .toBe(true);

    await page.keyboard.press('ArrowDown');

    await expect
      .poll(() => isActive(page.getByRole('menuitem', { name: 'Email' })))
      .toBe(true);

    await page.keyboard.press('m');

    await expect
      .poll(() => isActive(page.getByRole('menuitem', { name: 'Message' })))
      .toBe(true);

    await expect.poll(() => isActive(trigger)).toBe(true);

    // Right does nothing on a Menu Item without a submenu, and Left on a Menu
    // that isn't a submenu.
    await page.keyboard.press('ArrowRight');
    await expect(page.getByRole('menu', { name: 'Share' })).toBeFocused();

    await page.keyboard.press('ArrowLeft');
    await page.keyboard.press('ArrowLeft');

    await expect(page.getByRole('menu', { name: 'Label' })).toBeFocused();

    await expect(page.locator('slab-menu').first()).toHaveJSProperty(
      'open',
      true,
    );
  },
);

test(
  'swaps ArrowLeft and ArrowRight for a submenu in a right-to-left page',
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<div dir="rtl">
          <slab-menu label="Label">
            <button slot="anchor">Anchor</button>
            <slab-menu label="Share">
              <slab-menu-item slot="anchor">Share</slab-menu-item>
              <slab-menu-item>Email</slab-menu-item>
            </slab-menu>
          </slab-menu>
        </div>`,
    );

    const host = page.locator('slab-menu slab-menu');

    await page.getByRole('button').focus();
    await page.keyboard.press('ArrowDown');

    await page.keyboard.press('ArrowRight');
    await expect(host).toHaveJSProperty('open', false);

    await page.keyboard.press('ArrowLeft');
    await expect(host).toHaveJSProperty('open', true);
    await expect(page.getByRole('menu', { name: 'Share' })).toBeFocused();

    await page.keyboard.press('ArrowLeft');
    await expect(host).toHaveJSProperty('open', true);

    await page.keyboard.press('ArrowRight');
    await expect(host).toHaveJSProperty('open', false);
    await expect(page.getByRole('menu', { name: 'Label' })).toBeFocused();
  },
);

test(
  'clicks a Menu Item in a submenu and closes every Menu via Enter',
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-menu label="Label">
          <button slot="anchor">Anchor</button>
          <slab-menu label="Share">
            <slab-menu-item slot="anchor">Share</slab-menu-item>
            <slab-menu-item>Email</slab-menu-item>
          </slab-menu>
        </slab-menu>`,
    );

    const item = page.locator('slab-menu-item', { hasText: 'Email' });

    await page.getByRole('button').focus();
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('ArrowRight');

    await expect(item).toDispatchEvents(
      () => page.keyboard.press('Enter'),
      [{ type: 'click', bubbles: true, cancelable: true, composed: true }],
    );

    await expect(page.locator('slab-menu').first()).toHaveJSProperty(
      'open',
      false,
    );

    await expect(page.locator('slab-menu slab-menu')).toHaveJSProperty(
      'open',
      false,
    );

    await expect(page.getByRole('button')).toBeFocused();
  },
);

test(
  'closes every Menu via Tab from a submenu, and focus moves on from its anchor',
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-menu label="Label">
            <button slot="anchor">Anchor</button>
            <slab-menu label="Share">
              <slab-menu-item slot="anchor">Share</slab-menu-item>
              <slab-menu-item>Email</slab-menu-item>
            </slab-menu>
          </slab-menu>

          <button>After</button>`,
    );

    await page.getByRole('button', { name: 'Anchor' }).focus();
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('Tab');

    await expect(page.locator('slab-menu').first()).toHaveJSProperty(
      'open',
      false,
    );

    await expect(page.locator('slab-menu slab-menu')).toHaveJSProperty(
      'open',
      false,
    );

    await expect(page.getByRole('button', { name: 'After' })).toBeFocused();
  },
);

test(
  'tells screenreaders in WebKit which item becomes active, and whether it is checked',
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-menu label="Label">
          <button slot="anchor">Anchor</button>
          <slab-menu-item type="checkbox" checked>Bold</slab-menu-item>
          <slab-menu-item type="checkbox">Italic</slab-menu-item>
        </slab-menu>`,
    );

    // Safari doesn't pass `ariaActiveDescendantElement` on to VoiceOver, so
    // the active item, and its state, is announced there instead.
    await page.evaluate(() => {
      const announcements: string[] = [];

      Object.assign(globalThis, { announcements });

      Object.defineProperty(navigator, 'userAgent', {
        configurable: true,
        value:
          'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Safari/605.1.15',
      });

      for (const prototype of [Element.prototype, Document.prototype]) {
        Object.defineProperty(prototype, 'ariaNotify', {
          configurable: true,
          value(message: string) {
            announcements.push(message);
          },
        });
      }
    });

    await page.getByRole('button').focus();
    await page.keyboard.press('Enter');
    await expect(page.getByRole('menu')).toBeFocused();
    await page.keyboard.press('ArrowDown');

    await expect
      .poll(() =>
        page.evaluate(
          () =>
            (globalThis as unknown as { announcements: string[] })
              .announcements,
        ),
      )
      .toStrictEqual(['Bold, checked', 'Italic']);
  },
);

for (const key of ['Enter', 'Space']) {
  test(
    `follows a Menu Item that is a link on ${key}`,
    { tag: '@keyboard' },
    async ({ render, page }) => {
      await render(
        () =>
          html`<slab-menu label="Label" open>
            <button slot="anchor">Anchor</button>
            <slab-menu-item href="#one">One</slab-menu-item>
          </slab-menu>`,
      );

      await expect(page.getByRole('menu')).toBeFocused();

      // Once, though its Menu clicks it and it clicks its link.
      await expect(page.locator('slab-menu-item')).toDispatchEvents(
        () => page.keyboard.press(key),
        [{ type: 'click', bubbles: true, cancelable: true, composed: true }],
      );

      await expect(page).toHaveURL(/#one$/);
      await expect(page.locator('slab-menu')).toHaveJSProperty('open', false);
    },
  );
}

test(
  'does not follow a link when its "click" is canceled',
  { tag: '@keyboard' },
  async ({ addEventListener, render, page }) => {
    await render(
      () =>
        html`<slab-menu label="Label" open>
          <button slot="anchor">Anchor</button>
          <slab-menu-item href="#one">One</slab-menu-item>
        </slab-menu>`,
    );

    await addEventListener(page.locator('slab-menu-item'), 'click', {
      preventDefault: true,
    });

    await expect(page.getByRole('menu')).toBeFocused();
    await page.keyboard.press('Enter');

    await expect(page.locator('slab-menu')).toHaveJSProperty('open', false);
    expect(new URL(page.url()).hash).toBe('');
  },
);

test(
  'stops at the last Menu Item while more is loading',
  { tag: '@keyboard' },
  async ({ render, page, setProperty }) => {
    await render(
      () =>
        html`<slab-menu label="Label" open busy>
          <button slot="anchor">Anchor</button>
          <slab-menu-item>One</slab-menu-item>
          <slab-menu-item>Two</slab-menu-item>
        </slab-menu>`,
    );

    const items = page.getByRole('menuitem');

    await expect(page.getByRole('menu')).toBeFocused();
    await page.keyboard.press('End');
    await page.keyboard.press('ArrowDown');

    expect(
      await items
        .nth(1)
        .evaluate((element) => element.matches(':state(active)')),
    ).toBe(true);

    await setProperty(page.locator('slab-menu'), 'busy', false);
    await page.keyboard.press('ArrowDown');

    expect(
      await items
        .nth(0)
        .evaluate((element) => element.matches(':state(active)')),
    ).toBe(true);
  },
);

for (const { key, name } of [
  { key: 'ArrowDown', name: 'One' },
  { key: 'ArrowUp', name: 'Two' },
]) {
  test(
    `moves to a Menu Item once they load when opened empty with ${key}`,
    { tag: '@keyboard' },
    async ({ render, page }) => {
      await render(
        () =>
          html`<slab-menu label="Label">
            <button slot="anchor">Anchor</button>
          </slab-menu>`,
      );

      await page.keyboard.press('Tab');
      await page.keyboard.press(key);
      await expect(page.getByRole('menu')).toBeFocused();

      await page.locator('slab-menu').evaluate((element) => {
        for (const text of ['One', 'Two']) {
          const item = document.createElement('slab-menu-item');
          item.textContent = text;
          element.append(item);
        }
      });

      await expect
        .poll(() =>
          page
            .getByRole('menuitem', { name })
            .evaluate((element) => element.matches(':state(active)')),
        )
        .toBe(true);
    },
  );
}
