import { html } from 'lit';
import { expect, test } from './playwright/test.js';
import { viteUrl } from './playwright/constants.js';
import type SortableList from './sortable-list.js';

// The items' labels, in order.
function getOrder(locator: import('@playwright/test').Locator) {
  return locator.evaluate<(string | undefined)[], void, SortableList>(
    (element) => {
      return element.items.map(({ label }) => label);
    },
  );
}

test('defines itself', { tag: '@miscellaneous' }, async ({ render, page }) => {
  await render(
    () =>
      html`<slab-sortable-list label="Label">
        <slab-sortable-list-item label="One">One</slab-sortable-list-item>
      </slab-sortable-list>`,
  );

  await expect(
    page.locator('slab-sortable-list'),
  ).toBeInTheCustomElementRegistry('slab-sortable-list');

  await expect(
    page.locator('slab-sortable-list-item'),
  ).toBeInTheCustomElementRegistry('slab-sortable-list-item');
});

test(
  'has only its own items as `items`',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-sortable-list label="Outer">
          <slab-sortable-list-item label="One">
            <slab-sortable-list label="Inner">
              <slab-sortable-list-item label="Inner one">
                Inner one
              </slab-sortable-list-item>
              <slab-sortable-list-item label="Inner two">
                Inner two
              </slab-sortable-list-item>
            </slab-sortable-list>
          </slab-sortable-list-item>
          <span>Not an item</span>
          <slab-sortable-list-item label="Two">Two</slab-sortable-list-item>
        </slab-sortable-list>`,
    );

    expect(
      await getOrder(page.locator('slab-sortable-list').first()),
    ).toStrictEqual(['One', 'Two']);
  },
);

test(
  'moves only its own items',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-sortable-list label="Outer">
          <slab-sortable-list-item label="One">
            <slab-sortable-list label="Inner">
              <slab-sortable-list-item label="Inner one">
                Inner one
              </slab-sortable-list-item>
              <slab-sortable-list-item label="Inner two">
                Inner two
              </slab-sortable-list-item>
            </slab-sortable-list>
          </slab-sortable-list-item>
          <slab-sortable-list-item label="Two">Two</slab-sortable-list-item>
        </slab-sortable-list>`,
    );

    await page.getByRole('button', { name: 'Reorder Inner one' }).focus();
    await page.keyboard.press('Space');
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('Space');

    expect(
      await getOrder(page.locator('slab-sortable-list').first()),
    ).toStrictEqual(['One', 'Two']);

    expect(
      await getOrder(page.locator('slab-sortable-list').nth(1)),
    ).toStrictEqual(['Inner two', 'Inner one']);
  },
);

test(
  'gives items it is given the role of list item, and takes it back',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-sortable-list label="Label">
          <slab-sortable-list-item label="One">One</slab-sortable-list-item>
          <slab-sortable-list-item label="Two" role="none">
            Two
          </slab-sortable-list-item>
        </slab-sortable-list>`,
    );

    const host = page.locator('slab-sortable-list');
    const items = page.locator('slab-sortable-list-item');

    await expect(items.first()).toHaveAttribute('role', 'listitem');

    // Its own.
    await expect(items.nth(1)).toHaveAttribute('role', 'none');

    await host.evaluate((element) => {
      const item = document.createElement('slab-sortable-list-item');
      item.label = 'Three';
      item.textContent = 'Three';
      element.append(item);
    });

    await expect(items.nth(2)).toHaveAttribute('role', 'listitem');

    await host.evaluate<void, void, SortableList>((element) => {
      const [first, second] = element.items;

      if (first && second) {
        document.body.append(first, second);
      }
    });

    await expect(
      page.locator('body > slab-sortable-list-item').first(),
    ).not.toHaveAttribute('role');

    await expect(
      page.locator('body > slab-sortable-list-item').nth(1),
    ).toHaveAttribute('role', 'none');
  },
);

test(
  'has `:state(grabbed)` while an item is picked up',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-sortable-list label="Label">
          <slab-sortable-list-item label="One">One</slab-sortable-list-item>
        </slab-sortable-list>`,
    );

    const item = page.locator('slab-sortable-list-item');

    const isGrabbed = () =>
      item.evaluate((element) => element.matches(':state(grabbed)'));

    expect(await isGrabbed()).toBe(false);

    await page.getByRole('button', { name: 'Reorder One' }).focus();
    await page.keyboard.press('Space');

    expect(await isGrabbed()).toBe(true);

    await page.keyboard.press('Space');

    expect(await isGrabbed()).toBe(false);
  },
);

// Safari on iOS can scroll the page during a drag, despite `touch-action:
// none`, unless "touchstart" is canceled. A plain event stands in for a
// touch, since not every browser here has `TouchEvent`.
test(
  'cancels "touchstart" on a handle so dragging does not scroll the page',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-sortable-list label="Label">
          <slab-sortable-list-item label="One">One</slab-sortable-list-item>
        </slab-sortable-list>`,
    );

    const isDefaultPrevented = await page
      .getByRole('button', { name: 'Reorder One' })
      .evaluate((element) => {
        const event = new Event('touchstart', {
          bubbles: true,
          cancelable: true,
        });

        element.dispatchEvent(event);

        return event.defaultPrevented;
      });

    expect(isDefaultPrevented).toBe(true);
  },
);

test(
  'describes the handle of an item defined after its list',
  { tag: '@miscellaneous' },
  async ({ page }) => {
    await page.goto(viteUrl);

    await page.evaluate(async () => {
      // In variables rather than written inline: TypeScript resolves a
      // literal specifier as a module, and these are paths the dev server
      // serves rather than ones TypeScript can resolve.
      const listPath = '/src/sortable-list.ts';

      const { default: SortableList } = (await import(listPath)) as {
        default: CustomElementConstructor;
      };

      const itemPath = '/src/sortable-list.item.ts';

      const { default: SortableListItem } = (await import(itemPath)) as {
        default: CustomElementConstructor;
      };

      window.customElements.define(
        'acme-sortable-list',
        class extends SortableList {},
      );

      document.body.innerHTML = `<acme-sortable-list label="Label">
        <acme-sortable-list-item label="One">One</acme-sortable-list-item>
      </acme-sortable-list>`;

      // Later, so the list has already rendered without it.
      await new Promise((resolve) => setTimeout(resolve, 0));

      window.customElements.define(
        'acme-sortable-list-item',
        class extends SortableListItem {},
      );
    });

    await expect(
      page.getByRole('button', { name: 'Reorder One' }),
    ).toHaveAccessibleDescription(/^Press Space/);
  },
);

test(
  'throws when `label` is undefined',
  { tag: '@miscellaneous' },
  async ({ render }) => {
    await expect(
      render(
        () =>
          html`<slab-sortable-list>
            <slab-sortable-list-item label="One">One</slab-sortable-list-item>
          </slab-sortable-list>`,
      ),
    ).rejects.toThrow();
  },
);

test(
  'throws when an item’s `label` is undefined',
  { tag: '@miscellaneous' },
  async ({ render }) => {
    await expect(
      render(
        () =>
          html`<slab-sortable-list label="Label">
            <slab-sortable-list-item>One</slab-sortable-list-item>
          </slab-sortable-list>`,
      ),
    ).rejects.toThrow();
  },
);

// A stand-in for `ariaNotify()`, since not every browser has one, and a real
// one can't be listened to. Runs in the page, passed to `evaluate()`.
function recordAnnouncements() {
  const announcements: string[] = [];

  Object.assign(globalThis, { announcements });

  Object.defineProperty(Element.prototype, 'ariaNotify', {
    configurable: true,
    value(message: string) {
      announcements.push(message);
    },
  });
}

function getAnnouncements() {
  return (globalThis as unknown as { announcements: string[] }).announcements;
}

test(
  'moves items through a view transition when they have a `view-transition-name`',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<style>
            slab-sortable-list-item {
              view-transition-name: match-element;
            }
          </style>

          <slab-sortable-list label="Label">
            <slab-sortable-list-item label="One">One</slab-sortable-list-item>
            <slab-sortable-list-item label="Two">Two</slab-sortable-list-item>
            <slab-sortable-list-item label="Three"
              >Three</slab-sortable-list-item
            >
          </slab-sortable-list>`,
    );

    await page.evaluate(recordAnnouncements);

    const host = page.locator('slab-sortable-list');
    const handle = page.getByRole('button', { name: 'Reorder One' });

    await handle.focus();
    await page.keyboard.press('Space');

    // Two in the same task: the second comes while the first is waiting on
    // its view transition, so it's ignored rather than moving from where the
    // item was.
    const isSecondPrevented = await handle.evaluate((element) => {
      const press = () => {
        const event = new KeyboardEvent('keydown', {
          bubbles: true,
          cancelable: true,
          composed: true,
          key: 'ArrowDown',
        });

        element.dispatchEvent(event);

        return event.defaultPrevented;
      };

      press();

      return press();
    });

    expect(isSecondPrevented).toBe(true);

    await expect
      .poll(() => getOrder(host))
      .toStrictEqual(['Two', 'One', 'Three']);

    await expect(host).toDispatchEvents(
      () => page.keyboard.press('Space'),
      [{ type: 'change' }],
    );

    await expect
      .poll(() => page.evaluate(getAnnouncements))
      .toStrictEqual([
        'One picked up at position 1 of 3',
        'One moved to position 2 of 3',
        'One dropped at position 2 of 3',
      ]);
  },
);

test(
  'puts an item back after a move that is waiting on its view transition',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<style>
            slab-sortable-list-item {
              view-transition-name: match-element;
            }
          </style>

          <slab-sortable-list label="Label">
            <slab-sortable-list-item label="One">One</slab-sortable-list-item>
            <slab-sortable-list-item label="Two">Two</slab-sortable-list-item>
          </slab-sortable-list>`,
    );

    await page.evaluate(recordAnnouncements);

    const host = page.locator('slab-sortable-list');
    const handle = page.getByRole('button', { name: 'Reorder One' });

    await handle.focus();
    await page.keyboard.press('Space');

    // Focus leaves in the same task as the move.
    await handle.evaluate((element) => {
      element.dispatchEvent(
        new KeyboardEvent('keydown', {
          bubbles: true,
          cancelable: true,
          composed: true,
          key: 'ArrowDown',
        }),
      );

      (element as HTMLElement).blur();
    });

    await expect
      .poll(() => page.evaluate(getAnnouncements))
      .toStrictEqual([
        'One picked up at position 1 of 2',
        'One moved to position 2 of 2',
        'Reorder canceled. One is back at position 1 of 2',
      ]);

    expect(await getOrder(host)).toStrictEqual(['One', 'Two']);
  },
);

test(
  'drops a dragged item after a move that is waiting on its view transition',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<style>
            slab-sortable-list-item {
              view-transition-name: match-element;
            }
          </style>

          <slab-sortable-list label="Label">
            <slab-sortable-list-item label="One">One</slab-sortable-list-item>
            <slab-sortable-list-item label="Two">Two</slab-sortable-list-item>
          </slab-sortable-list>`,
    );

    const host = page.locator('slab-sortable-list');

    await host.evaluate((element) => {
      Object.assign(globalThis, { changes: 0 });

      element.addEventListener('change', () => {
        (globalThis as unknown as { changes: number }).changes += 1;
      });
    });

    // Synthetic, so the moves and the drop come in the same task. The
    // capture is never really taken, so "lostpointercapture" is dispatched
    // too.
    await page
      .locator('slab-sortable-list-item')
      .first()
      .evaluate((item) => {
        const handle = item.shadowRoot?.querySelector('[part~="handle"]');

        const { bottom } = item.parentElement?.getBoundingClientRect() ?? {
          bottom: 0,
        };

        const dispatch = (target: Element | null | undefined, type: string) => {
          target?.dispatchEvent(
            new PointerEvent(type, {
              bubbles: true,
              button: 0,
              clientY: bottom + 10,
              composed: true,
              isPrimary: true,
              pointerId: 1,
            }),
          );
        };

        // `setPointerCapture()` throws for a pointer that isn't down.
        Object.defineProperty(item, 'setPointerCapture', {
          value: Function.prototype,
        });

        dispatch(handle, 'pointerdown');
        dispatch(item, 'pointermove');

        // Ignored while the first is waiting on its view transition.
        dispatch(item, 'pointermove');

        dispatch(item, 'lostpointercapture');
      });

    await expect.poll(() => getOrder(host)).toStrictEqual(['Two', 'One']);

    await expect
      .poll(() =>
        page.evaluate(
          () => (globalThis as unknown as { changes: number }).changes,
        ),
      )
      .toBe(1);
  },
);

test(
  'moves items at once for those who prefer less motion',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });

    await render(
      () =>
        html`<style>
            slab-sortable-list-item {
              view-transition-name: match-element;
            }
          </style>

          <slab-sortable-list label="Label">
            <slab-sortable-list-item label="One">One</slab-sortable-list-item>
            <slab-sortable-list-item label="Two">Two</slab-sortable-list-item>
          </slab-sortable-list>`,
    );

    const host = page.locator('slab-sortable-list');

    const order = await page
      .getByRole('button', { name: 'Reorder One' })
      .evaluate((element) => {
        const press = (key: string) => {
          element.dispatchEvent(
            new KeyboardEvent('keydown', {
              bubbles: true,
              cancelable: true,
              composed: true,
              key,
            }),
          );
        };

        press(' ');
        press('ArrowDown');

        // Read in the same task, before any view transition could have run.
        return document
          .querySelector<SortableList>('slab-sortable-list')
          ?.items.map((item) => item.label);
      });

    expect(order).toStrictEqual(['Two', 'One']);
    expect(await getOrder(host)).toStrictEqual(['Two', 'One']);
  },
);

test(
  'moves items at once without view transitions',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<style>
            slab-sortable-list-item {
              view-transition-name: match-element;
            }
          </style>

          <slab-sortable-list label="Label">
            <slab-sortable-list-item label="One">One</slab-sortable-list-item>
            <slab-sortable-list-item label="Two">Two</slab-sortable-list-item>
          </slab-sortable-list>`,
    );

    const order = await page
      .getByRole('button', { name: 'Reorder One' })
      .evaluate((element) => {
        // As in a browser that doesn't have them.
        Object.defineProperty(document, 'startViewTransition', {
          value: undefined,
        });

        const press = (key: string) => {
          element.dispatchEvent(
            new KeyboardEvent('keydown', {
              bubbles: true,
              cancelable: true,
              composed: true,
              key,
            }),
          );
        };

        press(' ');
        press('ArrowDown');

        return document
          .querySelector<SortableList>('slab-sortable-list')
          ?.items.map((item) => item.label);
      });

    expect(order).toStrictEqual(['Two', 'One']);
  },
);

// The items' labels in each list, in order.
function getLists(page: import('@playwright/test').Page) {
  return page
    .locator('slab-sortable-list')
    .evaluateAll((elements) =>
      (elements as SortableList[]).map((element) =>
        element.items.map(({ label }) => label),
      ),
    );
}

test(
  'moves an item to another list through a view transition, and puts it back after one',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<style>
            slab-sortable-list-item {
              view-transition-name: match-element;
            }
          </style>

          <slab-sortable-list label="To do" group="board">
            <slab-sortable-list-item label="One">One</slab-sortable-list-item>
          </slab-sortable-list>
          <slab-sortable-list label="Done" group="board"></slab-sortable-list>`,
    );

    await page.evaluate(recordAnnouncements);

    const handle = page.getByRole('button', { name: 'Reorder One' });

    await handle.focus();
    await page.keyboard.press('Space');

    // Focus leaves in the same task as the move.
    await handle.evaluate((element) => {
      element.dispatchEvent(
        new KeyboardEvent('keydown', {
          bubbles: true,
          cancelable: true,
          composed: true,
          key: 'ArrowRight',
        }),
      );

      (element as HTMLElement).blur();
    });

    // Until it's back, it's where it started, so that alone doesn't tell
    // it was put back.
    await expect
      .poll(() => page.evaluate(getAnnouncements))
      .toStrictEqual([
        'One picked up at position 1 of 1',
        'One moved to Done, position 1 of 1',
        'Reorder canceled. One is back at position 1 of 1',
      ]);

    expect(await getLists(page)).toStrictEqual([['One'], []]);
  },
);

test(
  'drops an item dragged to another list after a move that is waiting on its view transition',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<style>
            slab-sortable-list-item {
              view-transition-name: match-element;
            }
          </style>

          <div style="display: flex; gap: 2rem">
            <slab-sortable-list label="To do" group="board" style="flex: 1">
              <slab-sortable-list-item label="One">One</slab-sortable-list-item>
            </slab-sortable-list>
            <slab-sortable-list label="Done" group="board" style="flex: 1">
              <slab-sortable-list-item label="Two">Two</slab-sortable-list-item>
            </slab-sortable-list>
          </div>`,
    );

    await page.evaluate(recordAnnouncements);

    // Synthetic, so the move and the drop come in the same task. The capture
    // is never really taken, so "lostpointercapture" is dispatched too.
    await page
      .locator('slab-sortable-list-item')
      .first()
      .evaluate((item) => {
        const handle = item.shadowRoot?.querySelector('[part~="handle"]');
        const done = document.querySelectorAll('slab-sortable-list')[1];

        const { bottom, left } = done?.getBoundingClientRect() ?? {
          bottom: 0,
          left: 0,
        };

        const dispatch = (target: Element | null | undefined, type: string) => {
          target?.dispatchEvent(
            new PointerEvent(type, {
              bubbles: true,
              button: 0,
              clientX: left + 10,
              clientY: bottom - 2,
              composed: true,
              isPrimary: true,
              pointerId: 1,
            }),
          );
        };

        // `setPointerCapture()` throws for a pointer that isn't down.
        Object.defineProperty(item, 'setPointerCapture', {
          value: Function.prototype,
        });

        dispatch(handle, 'pointerdown');
        dispatch(item, 'pointermove');
        dispatch(item, 'lostpointercapture');
      });

    await expect.poll(() => getLists(page)).toStrictEqual([[], ['Two', 'One']]);

    await expect
      .poll(() => page.evaluate(getAnnouncements))
      .toStrictEqual(['One dropped at position 2 of 2']);
  },
);

test(
  'trades items only with the lists in its group that are on the page, in page order',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-sortable-list label="To do" group="board">
            <slab-sortable-list-item label="One">One</slab-sortable-list-item>
          </slab-sortable-list>
          <slab-sortable-list label="Done" group="board"></slab-sortable-list>`,
    );

    await page.evaluate(() => {
      const [first, last] = document.querySelectorAll('slab-sortable-list');

      // Added after the others, but before them on the page.
      const backlog = document.createElement('slab-sortable-list');
      backlog.label = 'Backlog';
      backlog.group = 'board';
      first?.before(backlog);

      // Gone from the page.
      last?.remove();
    });

    await page.getByRole('button', { name: 'Reorder One' }).focus();
    await page.keyboard.press('Space');
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('ArrowLeft');
    await page.keyboard.press('ArrowLeft');
    await page.keyboard.press('Space');

    expect(await getLists(page)).toStrictEqual([['One'], []]);
  },
);

test(
  'describes each handle with how to move its item to another list in its group',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-sortable-list label="To do" group="board">
          <slab-sortable-list-item label="One">One</slab-sortable-list-item>
        </slab-sortable-list>`,
    );

    await expect(
      page.getByRole('button', { name: 'Reorder One' }),
    ).toHaveAccessibleDescription(
      'Press Space to pick it up. Then use the up and down arrow keys to move it, the left and right arrow keys to move it to another list, Space to drop it, and Escape to cancel.',
    );
  },
);
