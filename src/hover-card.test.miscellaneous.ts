import { html } from 'lit';
import { expect, test } from './playwright/test.js';
import { viteUrl } from './playwright/constants.js';
import type HoverCard from './hover-card.js';

test('defines itself', { tag: '@miscellaneous' }, async ({ render, page }) => {
  await render(
    () =>
      html`<slab-hover-card>
        <div><a href="#">Link</a></div>
        <a href="#" slot="anchor">Anchor</a>
      </slab-hover-card>`,
  );

  await expect(page.locator('slab-hover-card')).toBeInTheCustomElementRegistry(
    'slab-hover-card',
  );
});

// Slab ships no styles, so restyling means subclassing: a consumer extends
// the class, sets `styles`, and registers the subclass under a tag of their
// own. The functional styles survive the subclass's own.
test(
  'can be extended and registered under another tag name',
  { tag: '@miscellaneous' },
  async ({ page }) => {
    await page.goto(viteUrl);

    await page.evaluate(async () => {
      // In a variable rather than written inline: TypeScript resolves a
      // literal specifier as a module, and this is a path the dev server
      // serves rather than one TypeScript can resolve.
      const path = '/src/hover-card.ts';

      const { default: Component } = (await import(path)) as {
        default: CustomElementConstructor;
      };

      window.customElements.define(
        'acme-hover-card',
        class extends Component {},
      );

      document.body.innerHTML = `<acme-hover-card open>
        <div><a href="#">Link</a></div>
        <a href="#" slot="anchor">Anchor</a>
      </acme-hover-card>`;
    });

    await expect(
      page.locator('acme-hover-card'),
    ).toBeInTheCustomElementRegistry('acme-hover-card');

    await expect(page.locator('[data-test="card"]')).toBeVisible();
  },
);

test(
  'is open in the top layer when `open` is set',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-hover-card open>
          <div><a href="#">Link</a></div>
          <a href="#" slot="anchor">Anchor</a>
        </slab-hover-card>`,
    );

    const card = page.locator('[data-test="card"]');

    await expect(card).toBeVisible();
    await expect(card).toHaveJSProperty('popover', 'manual');

    await expect(
      page.locator('slab-hover-card').evaluate((element) => {
        return element.matches(':state(open)');
      }),
    ).resolves.toBe(true);
  },
);

// Each compares the card's box with its anchor's, rounded a pixel in the
// anchor's favor, since browsers lay out in fractions of one.
const placements = {
  bottom: (card: Box, anchor: Box) => card.y + 1 >= anchor.y + anchor.height,
  left: (card: Box, anchor: Box) => card.x + card.width <= anchor.x + 1,
  right: (card: Box, anchor: Box) => card.x + 1 >= anchor.x + anchor.width,
  top: (card: Box, anchor: Box) => card.y + card.height <= anchor.y + 1,
};

interface Box {
  x: number;
  y: number;
  width: number;
  height: number;
}

for (const [placement, isPlaced] of Object.entries(placements)) {
  test(
    `placement="${placement}"`,
    { tag: '@miscellaneous' },
    async ({ render, setAttribute, page }) => {
      // In the middle of the viewport, so there's room on every side and
      // nothing flips.
      await render(
        () =>
          html`<div
            style="display: grid; place-items: center; block-size: 100vh;"
          >
            <slab-hover-card open>
              <div><a href="#">Link</a></div>
              <a href="#" slot="anchor">Anchor</a>
            </slab-hover-card>
          </div>`,
      );

      // Set afterward because the template is rendered in the page, where
      // `placement` isn't in scope.
      await setAttribute(
        page.locator('slab-hover-card'),
        'placement',
        placement,
      );

      const anchor = await page
        .getByRole('link', { name: 'Anchor' })
        .boundingBox();

      const card = await page.locator('[data-test="card"]').boundingBox();

      expect(anchor && card && isPlaced(card, anchor)).toBe(true);
    },
  );
}

test(
  'flips when there is no room on its side',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-hover-card placement="top" open>
          <div><a href="#">Link</a></div>
          <a href="#" slot="anchor">Anchor</a>
        </slab-hover-card>`,
    );

    const anchor = await page
      .getByRole('link', { name: 'Anchor' })
      .boundingBox();

    const card = await page.locator('[data-test="card"]').boundingBox();

    expect(anchor && card && placements.bottom(card, anchor)).toBe(true);
  },
);

test(
  'closes when `open` is removed',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-hover-card open>
          <div><a href="#">Link</a></div>
          <a href="#" slot="anchor">Anchor</a>
        </slab-hover-card>`,
    );

    const host = page.locator('slab-hover-card');

    await expect(host).toDispatchEvents(
      () =>
        host.evaluate<void, void, HoverCard>((element) => {
          element.open = false;
        }),
      [
        {
          type: 'toggle',
          bubbles: false,
          cancelable: false,
          composed: false,
        },
      ],
    );

    await expect(page.locator('[data-test="card"]')).toBeHidden();
  },
);

test(
  'closes when disabled',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-hover-card open>
          <div><a href="#">Link</a></div>
          <a href="#" slot="anchor">Anchor</a>
        </slab-hover-card>`,
    );

    await page
      .locator('slab-hover-card')
      .evaluate<void, void, HoverCard>((element) => {
        element.disabled = true;
      });

    await expect(page.locator('slab-hover-card')).not.toHaveAttribute('open');
    await expect(page.locator('[data-test="card"]')).toBeHidden();
  },
);

test(
  'closes when removed while open',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-hover-card open>
          <div><a href="#">Link</a></div>
          <a href="#" slot="anchor">Anchor</a>
        </slab-hover-card>`,
    );

    await expect(page.locator('[data-test="card"]')).toBeVisible();

    await page.locator('slab-hover-card').evaluate((element) => {
      element.remove();
    });

    await expect(page.locator('[data-test="card"]')).toHaveCount(0);
  },
);

test(
  'throws without an anchor',
  { tag: '@miscellaneous' },
  async ({ render }) => {
    await expect(
      render(
        () =>
          html`<slab-hover-card>
            <div><a href="#">Link</a></div>
          </slab-hover-card>`,
      ),
    ).rejects.toThrow();
  },
);

test(
  'throws without content',
  { tag: '@miscellaneous' },
  async ({ render }) => {
    await expect(
      render(
        () =>
          html`<slab-hover-card>
            <a href="#" slot="anchor">Anchor</a>
          </slab-hover-card>`,
      ),
    ).rejects.toThrow();
  },
);

test(
  'dispatches "toggle" when it opens and closes',
  { tag: '@miscellaneous' },
  async ({ render, page, setProperty }) => {
    await render(
      () =>
        html`<slab-hover-card>
          <div><a href="#">Link</a></div>
          <a href="#" slot="anchor">Anchor</a>
        </slab-hover-card>`,
    );

    const host = page.locator('slab-hover-card');

    await host.evaluate((element) => {
      const events: string[] = [];

      element.addEventListener('toggle', (event) => {
        if (event instanceof ToggleEvent && event.target === element) {
          events.push(`${event.oldState} ${event.newState}`);
          element.dataset.events = events.join(', ');
        }
      });
    });

    await setProperty(host, 'open', true);
    await expect(host).toHaveAttribute('data-events', 'closed open');

    await setProperty(host, 'open', false);

    await expect(host).toHaveAttribute(
      'data-events',
      'closed open, open closed',
    );
  },
);

test(
  'opens and closes at once with `show()` and `hide()`',
  { tag: '@miscellaneous' },
  async ({ callMethod, render, page }) => {
    await render(
      () =>
        html`<slab-hover-card close-delay="60000" open-delay="60000">
          <div><a href="#">Link</a></div>
          <a href="#" slot="anchor">Anchor</a>
        </slab-hover-card>`,
    );

    const host = page.locator('slab-hover-card');
    const card = page.locator('[data-test="card"]');

    await callMethod(host, 'show');

    await expect(card).toBeVisible();
    await expect(host).toHaveJSProperty('open', true);

    await callMethod(host, 'hide');

    await expect(card).toBeHidden();
    await expect(host).toHaveJSProperty('open', false);
  },
);

test(
  'gives focus back to its anchor when hidden with focus in the card',
  { tag: '@miscellaneous' },
  async ({ callMethod, render, page }) => {
    await render(
      () =>
        html`<slab-hover-card open>
          <div><a href="#">Link</a></div>
          <a href="#" slot="anchor">Anchor</a>
        </slab-hover-card>`,
    );

    await page.getByRole('link', { name: 'Link' }).focus();
    await callMethod(page.locator('slab-hover-card'), 'hide');

    await expect(page.getByRole('link', { name: 'Anchor' })).toBeFocused();
  },
);

test(
  'does not open with `show()` when disabled',
  { tag: '@miscellaneous' },
  async ({ callMethod, render, page }) => {
    await render(
      () =>
        html`<slab-hover-card disabled>
          <div><a href="#">Link</a></div>
          <a href="#" slot="anchor">Anchor</a>
        </slab-hover-card>`,
    );

    const host = page.locator('slab-hover-card');

    await callMethod(host, 'show');

    await expect(page.locator('[data-test="card"]')).toBeHidden();
    await expect(host).toHaveJSProperty('open', false);
  },
);

test(
  'dispatches "beforetoggle", and stays closed when it\'s cancelled',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-hover-card>
          <div><a href="#">Link</a></div>
          <a href="#" slot="anchor">Anchor</a>
        </slab-hover-card>`,
    );

    const events = await page
      .locator('slab-hover-card')
      .evaluate(async (element: HTMLElement & { open: boolean }) => {
        const events: string[] = [];
        let isCancelling = true;

        element.addEventListener('beforetoggle', (event) => {
          const { cancelable, newState } = event as ToggleEvent;

          events.push(`beforetoggle ${newState} ${String(cancelable)}`);

          if (isCancelling) {
            event.preventDefault();
          }
        });

        element.addEventListener('toggle', (event) => {
          events.push(`toggle ${(event as ToggleEvent).newState}`);
        });

        // In the page, where `evaluate()` runs it, so it can't move out.
        // eslint-disable-next-line unicorn/consistent-function-scoping
        const settle = () => {
          return new Promise((resolve) => setTimeout(resolve, 100));
        };

        element.open = true;
        await settle();
        events.push(`open ${String(element.open)}`);

        isCancelling = false;
        element.open = true;
        await settle();
        events.push(`open ${String(element.open)}`);

        element.open = false;
        await settle();
        events.push(`open ${String(element.open)}`);

        return events;
      });

    expect(events).toStrictEqual([
      'beforetoggle open true',
      'open false',
      'beforetoggle open true',
      'toggle open',
      'open true',
      'beforetoggle closed false',
      'toggle closed',
      'open false',
    ]);
  },
);

test(
  "matches `:state(disabled)` while it's disabled",
  { tag: '@miscellaneous' },
  async ({ render, page, setProperty }) => {
    await render(
      () =>
        html`<slab-hover-card disabled>
          <div><a href="#">Link</a></div>
          <a href="#" slot="anchor">Anchor</a>
        </slab-hover-card>`,
    );

    const host = page.locator('slab-hover-card');

    await expect
      .poll(() =>
        host.evaluate((element) => element.matches(':state(disabled)')),
      )
      .toBe(true);

    await setProperty(host, 'disabled', false);

    await expect
      .poll(() =>
        host.evaluate((element) => element.matches(':state(disabled)')),
      )
      .toBe(false);
  },
);

test(
  "only opens or only closes when `toggle()` is forced, and returns whether it's open",
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-hover-card>
          <div><a href="#">Link</a></div>
          <a href="#" slot="anchor">Anchor</a>
        </slab-hover-card>`,
    );

    const results = await page
      .locator('slab-hover-card')
      .evaluate<[boolean, boolean][], void, HoverCard>((element) => {
        return [true, true, false, false, undefined, undefined].map((force) => [
          element.toggle(force),
          element.open,
        ]);
      });

    expect(results).toStrictEqual([
      [true, true],
      [true, true],
      [false, false],
      [false, false],
      [true, true],
      [false, false],
    ]);
  },
);

test(
  'returns false from `toggle()` when "beforetoggle" keeps it closed',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-hover-card>
          <div><a href="#">Link</a></div>
          <a href="#" slot="anchor">Anchor</a>
        </slab-hover-card>`,
    );

    const results = await page
      .locator('slab-hover-card')
      .evaluate<[boolean, boolean], void, HoverCard>((element) => {
        element.addEventListener('beforetoggle', (event) => {
          event.preventDefault();
        });

        return [element.toggle(), element.open];
      });

    expect(results).toStrictEqual([false, false]);
  },
);

test(
  "returns false from `toggle()` while it's disabled",
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-hover-card disabled>
          <div><a href="#">Link</a></div>
          <a href="#" slot="anchor">Anchor</a>
        </slab-hover-card>`,
    );

    const results = await page
      .locator('slab-hover-card')
      .evaluate<[boolean, boolean], void, HoverCard>((element) => {
        return [element.toggle(true), element.open];
      });

    expect(results).toStrictEqual([false, false]);
  },
);

test(
  'opens via `toggle()` before it is rendered, once it is',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    // Rendered so it's defined, for the one below that isn't rendered yet.
    await render(
      () =>
        html`<slab-hover-card>
          <div><a href="#">Link</a></div>
          <a href="#" slot="anchor">Anchor</a>
        </slab-hover-card>`,
    );

    const results = await page.evaluate(() => {
      const element = document.createElement('slab-hover-card') as HoverCard;

      return [element.toggle(), element.open];
    });

    expect(results).toStrictEqual([true, true]);
  },
);

test(
  'closes when it is moved',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-hover-card open
          ><button slot="anchor" type="button">Anchor</button>
          <div>Content</div></slab-hover-card
        >`,
    );

    const host = page.locator('slab-hover-card');

    await expect(host).toHaveJSProperty('open', true);

    await host.evaluate((element) => {
      const section = document.createElement('section');
      document.body.append(section);
      section.append(element);
    });

    await expect(host).toHaveJSProperty('open', false);

    // Its anchor still has what it got from it.
    await expect(page.getByRole('button')).toHaveAttribute('aria-details', /./);
  },
);

test(
  'returns focus when it closes inside a shadow root',
  { tag: '@miscellaneous' },
  async ({ callMethod, render, page }) => {
    await render(
      () =>
        html`<div id="root">
          <slab-hover-card
            ><button slot="anchor">Anchor</button
            ><button>Inside</button></slab-hover-card
          >
        </div>`,
    );

    await page.locator('#root').evaluate((element) => {
      const children = [...element.childNodes];
      element.attachShadow({ mode: 'open' }).append(...children);
    });

    const host = page.locator('slab-hover-card');
    const anchor = page.getByRole('button', { name: 'Anchor' });

    await anchor.focus();
    await callMethod(host, 'show');
    await page.getByRole('button', { name: 'Inside' }).focus();
    await callMethod(host, 'hide');
    await expect(anchor).toBeFocused();
  },
);
