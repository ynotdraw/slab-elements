import { html } from 'lit';
import { expect, test } from './playwright/test.js';
import { viteUrl } from './playwright/constants.js';
import type Popover from './popover.js';

test('defines itself', { tag: '@miscellaneous' }, async ({ render, page }) => {
  await render(
    () =>
      html`<slab-popover>
        <button slot="anchor">Anchor</button>
      </slab-popover>`,
  );

  await expect(page.locator('slab-popover')).toBeInTheCustomElementRegistry(
    'slab-popover',
  );
});

test(
  'is a native auto popover',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-popover>
          <button slot="anchor">Anchor</button>
        </slab-popover>`,
    );

    await expect(page.locator('[data-test="popover"]')).toHaveAttribute(
      'popover',
      'auto',
    );

    await expect(page.locator('[data-test="popover"]')).toBeHidden();
  },
);

test(
  'opens when `open` is set before it renders',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-popover open>
          <button slot="anchor">Anchor</button>
          Content
        </slab-popover>`,
    );

    await expect(page.locator('[data-test="popover"]')).toBeVisible();

    await expect(page.getByRole('button')).toHaveAttribute(
      'aria-expanded',
      'true',
    );
  },
);

test(
  'opens and closes when `open` is set',
  { tag: '@miscellaneous' },
  async ({ setProperty, render, page }) => {
    await render(
      () =>
        html`<slab-popover>
          <button slot="anchor">Anchor</button>
          Content
        </slab-popover>`,
    );

    const host = page.locator('slab-popover');
    const popover = page.locator('[data-test="popover"]');

    await setProperty(host, 'open', true);
    await expect(popover).toBeVisible();

    await setProperty(host, 'open', false);
    await expect(popover).toBeHidden();
  },
);

test(
  'opens and closes via `show()`, `hide()` and `toggle()`',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-popover>
          <button slot="anchor">Anchor</button>
          Content
        </slab-popover>`,
    );

    // `open` is right as soon as each returns, not a task later. Calling
    // `show()` or `hide()` a second time does nothing.
    const states = await page
      .locator('slab-popover')
      .evaluate<boolean[], void, Popover>((element) => {
        const states: boolean[] = [];

        for (const method of [
          'show',
          'show',
          'hide',
          'hide',
          'toggle',
          'toggle',
        ] as const) {
          element[method]();
          states.push(element.open);
        }

        return states;
      });

    expect(states).toStrictEqual([true, true, false, false, true, false]);
  },
);

test(
  "only opens or only closes when `toggle()` is forced, and returns whether it's open",
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-popover>
          <button slot="anchor">Anchor</button>
          Content
        </slab-popover>`,
    );

    const results = await page
      .locator('slab-popover')
      .evaluate<[boolean, boolean][], void, Popover>((element) => {
        return [true, true, false, false, undefined].map((force) => [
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
    ]);
  },
);

test(
  'dispatches its popover\'s "beforetoggle" and "toggle"',
  { tag: '@miscellaneous' },
  async ({ callMethod, render, page }) => {
    await render(
      () =>
        html`<slab-popover>
          <button slot="anchor">Anchor</button>
          Content
        </slab-popover>`,
    );

    const host = page.locator('slab-popover');

    await host.evaluate((element) => {
      const events: string[] = [];

      for (const type of ['beforetoggle', 'toggle']) {
        element.addEventListener(type, (event) => {
          if (event instanceof ToggleEvent) {
            events.push(`${event.type} ${event.oldState} ${event.newState}`);
            element.dataset.events = events.join(', ');
          }
        });
      }
    });

    await callMethod(host, 'show');

    await expect(host).toHaveAttribute(
      'data-events',
      'beforetoggle closed open, toggle closed open',
    );

    await callMethod(host, 'hide');

    await expect(host).toHaveAttribute(
      'data-events',
      'beforetoggle closed open, toggle closed open, beforetoggle open closed, toggle open closed',
    );
  },
);

test(
  'stays closed when closed before its opening "toggle" arrives',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-popover>
          <button slot="anchor">Anchor</button>
          Content
        </slab-popover>`,
    );

    const host = page.locator('slab-popover');

    await host.evaluate<void, void, Popover>(async (element) => {
      element.show();
      element.hide();

      // "toggle" is queued as a task.
      await new Promise((resolve) => setTimeout(resolve, 0));
    });

    await expect(host).not.toHaveAttribute('open');
    await expect(page.locator('[data-test="popover"]')).toBeHidden();
  },
);

test(
  'stays closed when "beforetoggle" is cancelled',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-popover>
          <button slot="anchor">Anchor</button>
          Content
        </slab-popover>`,
    );

    const host = page.locator('slab-popover');

    await host.evaluate<void, void, Popover>((element) => {
      element.addEventListener('beforetoggle', (event) => {
        event.preventDefault();
      });

      element.open = true;
    });

    await page.getByRole('button').click();

    await expect(page.locator('[data-test="popover"]')).toBeHidden();
    await expect(host).not.toHaveAttribute('open');

    await expect(page.getByRole('button')).toHaveAttribute(
      'aria-expanded',
      'false',
    );
  },
);

test(
  'sets `aria-expanded` on an anchor slotted later',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(() => html`<slab-popover open>Content</slab-popover>`);

    await page.locator('slab-popover').evaluate((element) => {
      const button = document.createElement('button');

      button.slot = 'anchor';
      button.textContent = 'Anchor';
      element.append(button);
    });

    await expect(page.getByRole('button')).toHaveAttribute(
      'aria-expanded',
      'true',
    );
  },
);

test(
  'does nothing when shown or hidden before it renders',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(() => html`<slab-popover>Content</slab-popover>`);

    // Created but not connected, so there's no popover yet to open.
    const isOpen = await page.evaluate(() => {
      const popover = document.createElement('slab-popover');

      popover.show();
      popover.toggle();
      popover.hide();

      return popover.open;
    });

    expect(isOpen).toBe(false);
  },
);

test(
  'opens without an anchor',
  { tag: '@miscellaneous' },
  async ({ callMethod, render, page }) => {
    await render(() => html`<slab-popover>Content</slab-popover>`);

    await callMethod(page.locator('slab-popover'), 'show');

    await expect(page.locator('[data-test="popover"]')).toBeVisible();
  },
);

// Each compares the popover's box with its anchor's, rounded a pixel in the
// anchor's favor, since browsers lay out in fractions of one.
const placements = {
  bottom: (popover: Box, anchor: Box) =>
    popover.y + 1 >= anchor.y + anchor.height,
  left: (popover: Box, anchor: Box) =>
    popover.x + popover.width <= anchor.x + 1,
  right: (popover: Box, anchor: Box) =>
    popover.x + 1 >= anchor.x + anchor.width,
  top: (popover: Box, anchor: Box) =>
    popover.y + popover.height <= anchor.y + 1,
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
            <slab-popover open>
              <button slot="anchor">Anchor</button>
              Content
            </slab-popover>
          </div>`,
      );

      // Set afterward because the template is rendered in the page, where
      // `placement` isn't in scope.
      await setAttribute(page.locator('slab-popover'), 'placement', placement);

      const anchor = await page.getByRole('button').boundingBox();
      const popover = await page.locator('[data-test="popover"]').boundingBox();

      expect(anchor && popover && isPlaced(popover, anchor)).toBe(true);
    },
  );
}

test(
  'flips when there is no room on its side',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-popover placement="top" open>
          <button slot="anchor">Anchor</button>
          Content
        </slab-popover>`,
    );

    const anchor = await page.getByRole('button').boundingBox();
    const popover = await page.locator('[data-test="popover"]').boundingBox();

    expect(anchor && popover && placements.bottom(popover, anchor)).toBe(true);
  },
);

// Each compares the edges that `align` lines up, rounded a pixel either way.
const alignments = {
  bottom: {
    center: (popover: Box, anchor: Box) =>
      Math.abs(popover.x + popover.width / 2 - (anchor.x + anchor.width / 2)) <=
      1,
    end: (popover: Box, anchor: Box) =>
      Math.abs(popover.x + popover.width - (anchor.x + anchor.width)) <= 1,
    start: (popover: Box, anchor: Box) => Math.abs(popover.x - anchor.x) <= 1,
  },
  right: {
    center: (popover: Box, anchor: Box) =>
      Math.abs(
        popover.y + popover.height / 2 - (anchor.y + anchor.height / 2),
      ) <= 1,
    end: (popover: Box, anchor: Box) =>
      Math.abs(popover.y + popover.height - (anchor.y + anchor.height)) <= 1,
    start: (popover: Box, anchor: Box) => Math.abs(popover.y - anchor.y) <= 1,
  },
};

for (const [placement, aligns] of Object.entries(alignments)) {
  for (const [align, isAligned] of Object.entries(aligns)) {
    test(
      `placement="${placement}" align="${align}"`,
      { tag: '@miscellaneous' },
      async ({ render, setAttribute, page }) => {
        // The anchor is bigger than the popover both ways, so each alignment
        // puts the popover somewhere different.
        await render(
          () =>
            html`<div
              style="display: grid; place-items: center; block-size: 100vh;"
            >
              <slab-popover open>
                <button
                  slot="anchor"
                  style="block-size: 8rem; inline-size: 16rem;"
                >
                  Anchor
                </button>
                <span style="display: block; inline-size: 2rem;">Content</span>
              </slab-popover>
            </div>`,
        );

        await setAttribute(
          page.locator('slab-popover'),
          'placement',
          placement,
        );

        await setAttribute(page.locator('slab-popover'), 'align', align);

        const anchor = await page.getByRole('button').boundingBox();

        const popover = await page
          .locator('[data-test="popover"]')
          .boundingBox();

        expect(anchor && popover && isAligned(popover, anchor)).toBe(true);
      },
    );
  }
}

test(
  'lines up with the start of its anchor in a right-to-left page',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    // On the root rather than on an element around the popover, because
    // Firefox mirrors every anchor-positioned popover, Slab's or not, across
    // the viewport when an element between it and the root is right-to-left.
    await render(
      () =>
        html`<div
          style="display: grid; place-items: center; block-size: 100vh;"
        >
          <slab-popover align="start">
            <button slot="anchor" style="inline-size: 16rem;">Anchor</button>
            <span style="display: block; inline-size: 2rem;">Content</span>
          </slab-popover>
        </div>`,
    );

    await page.evaluate(() => {
      document.documentElement.dir = 'rtl';
    });

    await page.getByRole('button').click();

    const anchor = await page.getByRole('button').boundingBox();
    const popover = await page.locator('[data-test="popover"]').boundingBox();

    expect(Math.round((popover?.x ?? 0) + (popover?.width ?? 0))).toBe(
      Math.round((anchor?.x ?? 0) + (anchor?.width ?? 0)),
    );
  },
);

test(
  'sits `offset` pixels farther from its anchor',
  { tag: '@miscellaneous' },
  async ({ render, setAttribute, page }) => {
    await render(
      () =>
        html`<div
          style="display: grid; place-items: center; block-size: 100vh;"
        >
          <slab-popover open>
            <button slot="anchor">Anchor</button>
            Content
          </slab-popover>
        </div>`,
    );

    const popover = page.locator('[data-test="popover"]');
    const before = await popover.boundingBox();

    await setAttribute(page.locator('slab-popover'), 'offset', '12');

    const after = await popover.boundingBox();

    expect(after && before && Math.round(after.y - before.y)).toBe(12);

    // On the side it's on, so it moves the other way above its anchor.
    await setAttribute(page.locator('slab-popover'), 'placement', 'top');

    const anchor = await page.getByRole('button').boundingBox();
    const above = await popover.boundingBox();

    expect(
      anchor && above && Math.round(anchor.y - (above.y + above.height)),
    ).toBe(12);
  },
);

test(
  'keeps its offset when it flips',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    // At the top of the page, so there's no room above and it flips below.
    await render(
      () =>
        html`<slab-popover offset="12" placement="top" open>
          <button slot="anchor">Anchor</button>
          Content
        </slab-popover>`,
    );

    const anchor = await page.getByRole('button').boundingBox();
    const popover = await page.locator('[data-test="popover"]').boundingBox();

    expect(
      anchor && popover && Math.round(popover.y - (anchor.y + anchor.height)),
    ).toBe(12);
  },
);

// Slab ships no styles, so restyling means subclassing: a consumer extends the
// class, sets `styles`, and registers the subclass under a tag of their own.
test(
  'can be extended and registered under another tag name',
  { tag: '@miscellaneous' },
  async ({ page }) => {
    await page.goto(viteUrl);

    await page.evaluate(async () => {
      // In a variable rather than written inline: TypeScript resolves a
      // literal specifier as a module, and this is a path the dev server
      // serves rather than one TypeScript can resolve.
      const path = '/src/popover.ts';

      const { default: Component } = (await import(path)) as {
        default: CustomElementConstructor;
      };

      window.customElements.define('acme-popover', class extends Component {});

      document.body.innerHTML = `<acme-popover></acme-popover>`;
    });

    await expect(page.locator('acme-popover')).toBeInTheCustomElementRegistry(
      'acme-popover',
    );
  },
);

test(
  "matches `:state(open)` while it's open",
  { tag: '@miscellaneous' },
  async ({ render, page, setProperty }) => {
    await render(
      () =>
        html`<slab-popover open>
          <button slot="anchor">Anchor</button>
        </slab-popover>`,
    );

    const host = page.locator('slab-popover');

    await expect
      .poll(() => host.evaluate((element) => element.matches(':state(open)')))
      .toBe(true);

    await setProperty(host, 'open', false);

    await expect
      .poll(() => host.evaluate((element) => element.matches(':state(open)')))
      .toBe(false);
  },
);

test(
  'closes when it is moved',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-popover open
          ><button slot="anchor" type="button">Anchor</button>
          <div>Content</div></slab-popover
        >`,
    );

    const host = page.locator('slab-popover');

    await expect(host).toHaveJSProperty('open', true);

    await host.evaluate((element) => {
      const section = document.createElement('section');
      document.body.append(section);
      section.append(element);
    });

    await expect(host).toHaveJSProperty('open', false);

    await expect(page.getByRole('button')).toHaveAttribute(
      'aria-expanded',
      'false',
    );
  },
);

test(
  'dispatches no "toggle" of its own when a Disclosure inside it toggles',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-popover label="Label" open>
          <button slot="anchor">Anchor</button>
          <slab-disclosure label="Disclosure" open>Content</slab-disclosure>
        </slab-popover>`,
    );

    const host = page.locator('slab-popover');
    const disclosure = page.locator('slab-disclosure');

    await expect(page.getByText('Content')).toBeVisible();

    const targets = await host.evaluateHandle((element) => {
      const targets: string[] = [];

      element.addEventListener('toggle', ({ target }) => {
        targets.push((target as Element).localName);
      });

      return targets;
    });

    await disclosure.getByText('Disclosure').click();
    await expect(disclosure).toHaveJSProperty('open', false);

    // The Disclosure's still gets out, as it would from any other element.
    await expect
      .poll(() => targets.jsonValue())
      .toStrictEqual(['slab-disclosure']);

    await expect(host).toHaveJSProperty('open', true);
  },
);

test(
  'returns focus when it closes inside a shadow root',
  { tag: '@miscellaneous' },
  async ({ callMethod, render, page }) => {
    await render(
      () =>
        html`<div id="root">
          <slab-popover
            ><button slot="anchor">Anchor</button
            ><button>Inside</button></slab-popover
          >
        </div>`,
    );

    await page.locator('#root').evaluate((element) => {
      const children = [...element.childNodes];
      element.attachShadow({ mode: 'open' }).append(...children);
    });

    const host = page.locator('slab-popover');
    const anchor = page.getByRole('button', { name: 'Anchor' });

    await anchor.focus();
    await callMethod(host, 'show');
    await page.getByRole('button', { name: 'Inside' }).focus();
    await callMethod(host, 'hide');
    await expect(anchor).toBeFocused();
  },
);
