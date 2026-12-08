import { html } from 'lit';
import { expect, test } from './playwright/test.js';
import { viteUrl } from './playwright/constants.js';

// Slab ships no styles, so a scrollbar is as thin as its content: nothing.
// Tests give the host and the scrollbars a size. The viewport is 100 pixels
// tall and shows a quarter of what's 400 pixels tall, so the thumb is a
// quarter of its 100-pixel track, and moves along the other 75 pixels as the
// viewport scrolls its 300.

test('defines itself', { tag: '@miscellaneous' }, async ({ render, page }) => {
  await render(
    () => html`<slab-scroll-area label="Label">Content</slab-scroll-area>`,
  );

  await expect(page.locator('slab-scroll-area')).toBeInTheCustomElementRegistry(
    'slab-scroll-area',
  );
});

test(
  'throws when `label` is undefined',
  { tag: '@miscellaneous' },
  async ({ render }) => {
    await expect(
      render(() => html`<slab-scroll-area>Content</slab-scroll-area>`),
    ).rejects.toThrow();
  },
);

test(
  'shows a vertical scrollbar, sized to how much is in view, when it overflows vertically',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<style>
            slab-scroll-area {
              block-size: 100px;
              inline-size: 200px;
            }

            slab-scroll-area::part(scrollbar vertical) {
              inline-size: 10px;
            }

            slab-scroll-area::part(scrollbar horizontal) {
              block-size: 10px;
            }
          </style>

          <slab-scroll-area label="Label">
            <div style="block-size: 400px">Content</div>
          </slab-scroll-area>`,
    );

    const host = page.locator('slab-scroll-area');
    const vertical = page.locator('[part~="scrollbar"][part~="vertical"]');
    const thumb = page.locator('[part~="thumb"][part~="vertical"]');

    await expect(vertical).toBeVisible();
    await expect(thumb).toHaveCSS('height', '25px');
    await expect(thumb).toHaveCSS('translate', '0px');

    await expect(
      page.locator('[part~="scrollbar"][part~="horizontal"]'),
    ).toBeHidden();

    await expect(page.locator('[part~="corner"]')).toBeHidden();
    await expect(page.getByRole('region')).toHaveAttribute('tabindex', '0');

    expect(
      await host.evaluate((element) => [
        element.matches(':state(overflow-x)'),
        element.matches(':state(overflow-y)'),
        element.matches(':state(overflow-y-start)'),
        element.matches(':state(overflow-y-end)'),
      ]),
    ).toStrictEqual([false, true, false, true]);
  },
);

test(
  'shows no scrollbars and is not focusable when nothing overflows',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-scroll-area label="Label" style="block-size: 100px">
          <div style="block-size: 50px">Content</div>
        </slab-scroll-area>`,
    );

    const host = page.locator('slab-scroll-area');

    await expect(page.locator('[part~="scrollbar"]')).toHaveCount(2);
    await expect(page.locator('[part~="scrollbar"]').first()).toBeHidden();
    await expect(page.locator('[part~="scrollbar"]').last()).toBeHidden();
    await expect(page.locator('[part~="corner"]')).toBeHidden();
    await expect(page.getByRole('region')).not.toHaveAttribute('tabindex');

    expect(
      await host.evaluate((element) => [
        element.matches(':state(overflow-x)'),
        element.matches(':state(overflow-y)'),
        element.matches(':state(overflow-x-end)'),
        element.matches(':state(overflow-y-end)'),
      ]),
    ).toStrictEqual([false, false, false, false]);
  },
);

test(
  'keeps its scrollbars hidden whatever `display` they are given',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<style>
            slab-scroll-area::part(scrollbar),
            slab-scroll-area::part(corner) {
              display: block;
            }
          </style>

          <slab-scroll-area label="Label">Content</slab-scroll-area>`,
    );

    await expect(page.locator('[part~="scrollbar"]').first()).toBeHidden();
    await expect(page.locator('[part~="corner"]')).toBeHidden();
  },
);

test(
  'shows both scrollbars and the corner when it overflows both ways',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<style>
            slab-scroll-area {
              block-size: 100px;
              inline-size: 200px;
            }

            slab-scroll-area::part(scrollbar vertical) {
              inline-size: 10px;
            }

            slab-scroll-area::part(scrollbar horizontal) {
              block-size: 10px;
            }

            slab-scroll-area::part(corner) {
              block-size: 10px;
              inline-size: 10px;
            }
          </style>

          <slab-scroll-area label="Label">
            <div style="block-size: 400px; inline-size: 800px">Content</div>
          </slab-scroll-area>`,
    );

    await expect(
      page.locator('[part~="scrollbar"][part~="vertical"]'),
    ).toBeVisible();

    await expect(
      page.locator('[part~="scrollbar"][part~="horizontal"]'),
    ).toBeVisible();

    await expect(page.locator('[part~="thumb"][part~="horizontal"]')).toHaveCSS(
      'width',
      '50px',
    );

    await expect(page.locator('[part~="corner"]')).toBeVisible();
  },
);

test(
  'moves its thumb, and dispatches "scroll", as it scrolls',
  { tag: '@miscellaneous' },
  async ({ render, page, setProperty }) => {
    await render(
      () =>
        html`<style>
            slab-scroll-area {
              block-size: 100px;
              inline-size: 200px;
            }

            slab-scroll-area::part(scrollbar) {
              inline-size: 10px;
            }
          </style>

          <slab-scroll-area label="Label">
            <div style="block-size: 400px">Content</div>
          </slab-scroll-area>`,
    );

    const host = page.locator('slab-scroll-area');
    const thumb = page.locator('[part~="thumb"][part~="vertical"]');

    await expect(thumb).toHaveCSS('height', '25px');

    await expect(host).toDispatchEvents(
      () => setProperty(host, 'scrollTop', 150),
      [{ type: 'scroll', bubbles: false, cancelable: false, composed: false }],
    );

    await expect(host).toHaveJSProperty('scrollTop', 150);
    await expect(thumb).toHaveCSS('translate', '0px 37.5px');

    expect(
      await host.evaluate((element) => [
        element.matches(':state(overflow-y-start)'),
        element.matches(':state(overflow-y-end)'),
      ]),
    ).toStrictEqual([true, true]);

    await setProperty(host, 'scrollTop', 300);
    await expect(thumb).toHaveCSS('translate', '0px 75px');

    await expect
      .poll(() =>
        host.evaluate((element) => [
          element.matches(':state(overflow-y-start)'),
          element.matches(':state(overflow-y-end)'),
        ]),
      )
      .toStrictEqual([true, false]);
  },
);

test(
  'matches `:state(scrolling)` until it stops scrolling',
  { tag: '@miscellaneous' },
  async ({ render, page, setProperty }) => {
    await render(
      () =>
        html`<slab-scroll-area label="Label" style="block-size: 100px">
          <div style="block-size: 400px">Content</div>
        </slab-scroll-area>`,
    );

    await page.clock.install({ time: 0 });
    await page.clock.pauseAt(60_000);

    const host = page.locator('slab-scroll-area');

    await expect(host).toDispatchEvents(
      () => setProperty(host, 'scrollTop', 50),
      [{ type: 'scroll', bubbles: false, cancelable: false, composed: false }],
    );

    expect(
      await host.evaluate((element) => element.matches(':state(scrolling)')),
    ).toBe(true);

    await page.clock.runFor(200);

    expect(
      await host.evaluate((element) => element.matches(':state(scrolling)')),
    ).toBe(false);
  },
);

test(
  'dispatches "scrollend" where the browser does',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-scroll-area label="Label" style="block-size: 100px">
          <div style="block-size: 400px">Content</div>
        </slab-scroll-area>`,
    );

    const host = page.locator('slab-scroll-area');

    await expect(host).toDispatchEvents(
      () =>
        host.evaluate((element) => {
          element.shadowRoot
            ?.querySelector('[part~="viewport"]')
            ?.dispatchEvent(new Event('scrollend'));
        }),
      [
        {
          type: 'scrollend',
          bubbles: false,
          cancelable: false,
          composed: false,
        },
      ],
    );
  },
);

test(
  'stops matching `:state(scrolling)` when it is removed',
  { tag: '@miscellaneous' },
  async ({ render, page, setProperty }) => {
    await render(
      () =>
        html`<slab-scroll-area label="Label" style="block-size: 100px">
          <div style="block-size: 400px">Content</div>
        </slab-scroll-area>`,
    );

    const host = page.locator('slab-scroll-area');

    await expect(host).toDispatchEvents(
      () => setProperty(host, 'scrollTop', 50),
      [{ type: 'scroll', bubbles: false, cancelable: false, composed: false }],
    );

    expect(
      await host.evaluate((element) => {
        element.remove();
        return element.matches(':state(scrolling)');
      }),
    ).toBe(false);
  },
);

test(
  'starts its horizontal thumb on the right when right-to-left',
  { tag: '@miscellaneous' },
  async ({ render, page, setProperty }) => {
    await render(
      () =>
        html`<style>
            slab-scroll-area {
              inline-size: 200px;
            }

            slab-scroll-area::part(scrollbar) {
              block-size: 10px;
            }
          </style>

          <slab-scroll-area label="Label" dir="rtl">
            <div style="inline-size: 800px">Content</div>
          </slab-scroll-area>`,
    );

    const host = page.locator('slab-scroll-area');
    const thumb = page.locator('[part~="thumb"][part~="horizontal"]');

    // A quarter of the 200-pixel track, at its start on the right.
    await expect(thumb).toHaveCSS('width', '50px');
    await expect(thumb).toHaveCSS('translate', '0px');

    const thumbBox = await thumb.boundingBox();
    const hostBox = await page.locator('slab-scroll-area').boundingBox();

    expect(thumbBox?.x).toBe((hostBox?.x ?? 0) + 150);

    expect(
      await host.evaluate((element) => [
        element.matches(':state(overflow-x-start)'),
        element.matches(':state(overflow-x-end)'),
      ]),
    ).toStrictEqual([false, true]);

    // All the way to the left, where a right-to-left viewport ends.
    await setProperty(host, 'scrollLeft', -600);

    await expect(host).toHaveJSProperty('scrollLeft', -600);
    await expect(thumb).toHaveCSS('translate', '-150px');

    await expect
      .poll(() =>
        host.evaluate((element) => [
          element.matches(':state(overflow-x-start)'),
          element.matches(':state(overflow-x-end)'),
        ]),
      )
      .toStrictEqual([true, false]);
  },
);

test(
  'lets a thumb be made bigger than what is in view',
  { tag: '@miscellaneous' },
  async ({ render, page, setProperty }) => {
    await render(
      () =>
        html`<style>
            slab-scroll-area {
              block-size: 100px;
            }

            slab-scroll-area::part(scrollbar) {
              inline-size: 10px;
            }

            slab-scroll-area::part(thumb) {
              min-block-size: 50px;
            }
          </style>

          <slab-scroll-area label="Label">
            <div style="block-size: 400px">Content</div>
          </slab-scroll-area>`,
    );

    const host = page.locator('slab-scroll-area');
    const thumb = page.locator('[part~="thumb"][part~="vertical"]');

    await expect(thumb).toHaveCSS('height', '50px');

    // At the end of the 50 pixels it has left to move.
    await setProperty(host, 'scrollTop', 300);
    await expect(thumb).toHaveCSS('translate', '0px 50px');
  },
);

test(
  'follows what is slotted as it is added and resized',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-scroll-area
          label="Label"
          style="block-size: 100px; inline-size: 200px"
        >
          <div style="block-size: 50px">Content</div>
        </slab-scroll-area>`,
    );

    const host = page.locator('slab-scroll-area');
    const vertical = page.locator('[part~="scrollbar"][part~="vertical"]');
    const horizontal = page.locator('[part~="scrollbar"][part~="horizontal"]');

    await expect(vertical).toHaveCSS('display', 'none');

    await host.evaluate((element) => {
      const content = document.createElement('div');
      content.style.blockSize = '100px';
      element.append(content);
    });

    await expect(vertical).not.toHaveCSS('display', 'none');

    // Wider than the viewport, which only the slotted element's size says.
    await host.evaluate((element) => {
      (element.firstElementChild as HTMLElement).style.inlineSize = '400px';
    });

    await expect(horizontal).not.toHaveCSS('display', 'none');
  },
);

test(
  'follows what is slotted after it is moved',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<div id="elsewhere"></div>
          <slab-scroll-area label="Label" style="block-size: 100px">
            <div style="block-size: 50px">Content</div>
          </slab-scroll-area>`,
    );

    const host = page.locator('slab-scroll-area');
    const vertical = page.locator('[part~="scrollbar"][part~="vertical"]');

    await host.evaluate((element) => {
      document.querySelector('#elsewhere')?.append(element);
    });

    await expect(vertical).toHaveCSS('display', 'none');

    await host.evaluate((element) => {
      (element.firstElementChild as HTMLElement).style.blockSize = '400px';
    });

    await expect(vertical).not.toHaveCSS('display', 'none');
  },
);

test(
  'scrolls its viewport with `scrollTo()` and `scrollBy()`',
  { tag: '@miscellaneous' },
  async ({ callMethod, render, page, setProperty }) => {
    await render(
      () =>
        html`<slab-scroll-area
          label="Label"
          style="block-size: 100px; inline-size: 200px"
        >
          <div style="block-size: 400px; inline-size: 800px">Content</div>
        </slab-scroll-area>`,
    );

    const host = page.locator('slab-scroll-area');
    const viewport = page.getByRole('region');

    await expect(host).toHaveJSProperty('scrollHeight', 400);
    await expect(host).toHaveJSProperty('scrollWidth', 800);

    await callMethod(host, 'scrollTo', { left: 100, top: 100 });
    await expect(viewport).toHaveJSProperty('scrollTop', 100);
    await expect(viewport).toHaveJSProperty('scrollLeft', 100);

    await callMethod(host, 'scrollBy', 50, 25);
    await expect(viewport).toHaveJSProperty('scrollTop', 125);
    await expect(viewport).toHaveJSProperty('scrollLeft', 150);

    await setProperty(host, 'scrollLeft', 0);
    await expect(viewport).toHaveJSProperty('scrollLeft', 0);
  },
);

test(
  'scrolls nothing before it is rendered',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () => html`<slab-scroll-area label="Label">Content</slab-scroll-area>`,
    );

    expect(
      await page.evaluate(() => {
        const element = document.createElement('slab-scroll-area');

        element.scrollTop = 10;
        element.scrollLeft = 10;
        element.scrollTo({ top: 10 });
        element.scrollBy({ top: 10 });

        return [
          element.scrollTop,
          element.scrollLeft,
          element.scrollWidth,
          element.scrollHeight,
        ];
      }),
    ).toStrictEqual([0, 0, 0, 0]);
  },
);

test(
  'can be extended and registered under another tag name',
  { tag: '@miscellaneous' },
  async ({ page }) => {
    await page.goto(viteUrl);

    await page.evaluate(async () => {
      // In a variable rather than written inline: TypeScript resolves a
      // literal specifier as a module, and this is a path the dev server
      // serves rather than one TypeScript can resolve.
      const scrollAreaPath = '/src/scroll-area.ts';

      const { default: ScrollArea } = (await import(scrollAreaPath)) as {
        default: CustomElementConstructor;
      };

      window.customElements.define(
        'acme-scroll-area',
        class extends ScrollArea {},
      );

      document.body.innerHTML = `<acme-scroll-area label="Label">Content</acme-scroll-area>`;
    });

    await expect(
      page.locator('acme-scroll-area'),
    ).toBeInTheCustomElementRegistry('acme-scroll-area');

    await expect(page.getByRole('region', { name: 'Label' })).toBeVisible();
  },
);
