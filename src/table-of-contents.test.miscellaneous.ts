import { html } from 'lit';
import { expect, test } from './playwright/test.js';
import { viteUrl } from './playwright/constants.js';
import type TableOfContents from './table-of-contents.js';

test('defines itself', { tag: '@miscellaneous' }, async ({ render, page }) => {
  await render(
    () =>
      html`<slab-table-of-contents>
        <a href="#one">One</a>
      </slab-table-of-contents>`,
  );

  await expect(
    page.locator('slab-table-of-contents'),
  ).toBeInTheCustomElementRegistry('slab-table-of-contents');
});

/* eslint-disable lit-a11y/role-has-required-aria-attrs -- A heading role with no level is level 2, which is what's tested. */
test(
  'nests links by the levels of their headings',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-table-of-contents>
            <a href="#one">One</a>
            <a href="#one-a">One A</a>
            <a href="#one-a-i">One A i</a>
            <a href="#one-b">One B</a>
            <a href="#two">Two</a>
            <a href="#two-a">Two A</a>
            <a href="#three">Three</a>
            <a href="#three-a">Three A</a>
            <a href="#four">Four</a>
            <a href="#missing">Missing</a>
          </slab-table-of-contents>

          <h2 id="one">One</h2>
          <h3 id="one-a">One A</h3>
          <div aria-level="4" id="one-a-i" role="heading">One A i</div>
          <h3 id="one-b">One B</h3>
          <section id="two">
            <h2>Two</h2>
            <div id="two-a" role="heading">Two A</div>
          </section>
          <h2 id="three">Three</h2>
          <h5 id="three-a">Three A</h5>
          <p id="four">Four, with no heading</p>`,
    );

    // A link with no heading, or no section, is at the top level, and a
    // heading role with no level is level 2.
    await expect(page.locator('slab-table-of-contents')).toMatchAriaSnapshot(`
      - navigation:
        - list:
          - listitem:
            - link "One"
            - list:
              - listitem:
                - link "One A"
                - list:
                  - listitem:
                    - link "One A i"
              - listitem:
                - link "One B"
          - listitem:
            - link "Two"
          - listitem:
            - link "Two A"
          - listitem:
            - link "Three"
            - list:
              - listitem:
                - link "Three A"
          - listitem:
            - link "Four"
          - listitem:
            - link "Missing"
    `);
  },
);

/* eslint-enable lit-a11y/role-has-required-aria-attrs */

test(
  'puts its links at one level when none has a heading',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-table-of-contents>
            <a href="#one">One</a>
            <a href="#two">Two</a>
          </slab-table-of-contents>

          <p id="one">One</p>
          <p id="two">Two</p>`,
    );

    await expect(page.locator('slab-table-of-contents')).toMatchAriaSnapshot(`
      - navigation:
        - list:
          - listitem:
            - link "One"
          - listitem:
            - link "Two"
    `);
  },
);

test(
  'marks the first section in view when none has reached the top',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-table-of-contents>
            <a href="#one">One</a>
            <a href="#two">Two</a>
          </slab-table-of-contents>

          <h2 id="one">One</h2>
          <p style="block-size: 2000px">…</p>
          <h2 id="two">Two</h2>
          <p style="block-size: 2000px">…</p>`,
    );

    const host = page.locator('slab-table-of-contents');

    await expect(page.getByRole('link', { name: 'One' })).toHaveAttribute(
      'aria-current',
      'true',
    );

    await expect(page.getByRole('link', { name: 'Two' })).not.toHaveAttribute(
      'aria-current',
    );

    await expect(host.locator('[part="item current"]')).toHaveCount(1);

    const current = await host.evaluate<
      string | undefined,
      void,
      TableOfContents
    >((element) => element.current?.textContent);

    expect(current).toBe('One');
  },
);

test(
  'marks no section above the first, until one is in view',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-table-of-contents>
            <a href="#one">One</a>
          </slab-table-of-contents>

          <p style="block-size: 2000px">…</p>
          <h2 id="one">One</h2>
          <p style="block-size: 2000px">…</p>`,
    );

    const host = page.locator('slab-table-of-contents');
    const link = page.getByRole('link', { name: 'One' });

    await expect(link).not.toHaveAttribute('aria-current');

    const current = await host.evaluate<boolean, void, TableOfContents>(
      (element) => element.current === null,
    );

    expect(current).toBe(true);

    await page.evaluate(() => {
      window.scrollTo(0, 1500);
    });

    await expect(link).toHaveAttribute('aria-current', 'true');
  },
);

test(
  'marks the last section scrolled up to the top as the page scrolls',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-table-of-contents>
            <a href="#one">One</a>
            <a href="#two">Two</a>
            <a href="#three">Three</a>
          </slab-table-of-contents>

          <h2 id="one">One</h2>
          <p style="block-size: 2000px">…</p>
          <h2 id="two">Two</h2>
          <p style="block-size: 2000px">…</p>
          <h2 id="three">Three</h2>
          <p style="block-size: 2000px">…</p>`,
    );

    const host = page.locator('slab-table-of-contents');
    const one = page.getByRole('link', { name: 'One' });
    const two = page.getByRole('link', { name: 'Two' });

    await expect(one).toHaveAttribute('aria-current', 'true');

    await expect(host).toDispatchEvents(
      () =>
        page.locator('#two').evaluate((element) => {
          element.scrollIntoView();
        }),
      [
        {
          type: 'currentchange',
          bubbles: true,
          cancelable: false,
          composed: true,
        },
      ],
    );

    await expect(two).toHaveAttribute('aria-current', 'true');
    await expect(one).not.toHaveAttribute('aria-current');

    await test.step('still the same section further down it', async () => {
      await expect(host).not.toDispatchEvents(
        () =>
          page.evaluate(() => {
            window.scrollBy(0, 500);
          }),
        [{ type: 'currentchange' }],
      );

      await expect(two).toHaveAttribute('aria-current', 'true');
    });

    await test.step('back up', async () => {
      await page.evaluate(() => {
        window.scrollBy(0, -1000);
      });

      await expect(one).toHaveAttribute('aria-current', 'true');
      await expect(two).not.toHaveAttribute('aria-current');
    });
  },
);

test(
  'marks the section the URL points to, or the last in view, at the end',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-table-of-contents>
            <a href="#one">One</a>
            <a href="#two">Two</a>
            <a href="#three">Three</a>
          </slab-table-of-contents>

          <h2 id="one">One</h2>
          <p style="block-size: 2000px">…</p>
          <h2 id="two">Two</h2>
          <p>…</p>
          <h2 id="three">Three</h2>
          <p>…</p>`,
    );

    const two = page.getByRole('link', { name: 'Two' });
    const three = page.getByRole('link', { name: 'Three' });

    await page.evaluate(() => {
      window.scrollTo(0, document.documentElement.scrollHeight);
    });

    await expect(three).toHaveAttribute('aria-current', 'true');

    // Following its link can't scroll it to the top, since there's no further
    // to scroll, so the URL says which it is.
    await page.evaluate(() => {
      location.hash = '#two';
    });

    await expect(two).toHaveAttribute('aria-current', 'true');
    await expect(three).not.toHaveAttribute('aria-current');
  },
);

test(
  'marks the last section reached at the end when none is in view',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-table-of-contents>
            <a href="#one">One</a>
          </slab-table-of-contents>

          <h2 id="one">One</h2>
          <p style="block-size: 4000px">…</p>`,
    );

    await page.evaluate(() => {
      window.scrollTo(0, document.documentElement.scrollHeight);
    });

    const current = await page
      .locator('slab-table-of-contents')
      .evaluate<string | undefined, void, TableOfContents>(
        (element) => element.current?.textContent,
      );

    expect(current).toBe('One');

    await expect(page.getByRole('link', { name: 'One' })).toHaveAttribute(
      'aria-current',
      'true',
    );
  },
);

test(
  'takes `scroll-padding-top` and `scroll-margin-top` into account',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<style>
            html {
              scroll-padding-top: 100px;
            }

            #three {
              scroll-margin-top: 50px;
            }
          </style>

          <slab-table-of-contents>
            <a href="#one">One</a>
            <a href="#two">Two</a>
            <a href="#three">Three</a>
          </slab-table-of-contents>

          <h2 id="one">One</h2>
          <p style="block-size: 2000px">…</p>
          <h2 id="two">Two</h2>
          <p style="block-size: 2000px">…</p>
          <h2 id="three">Three</h2>
          <p style="block-size: 2000px">…</p>`,
    );

    const one = page.getByRole('link', { name: 'One' });
    const two = page.getByRole('link', { name: 'Two' });
    const three = page.getByRole('link', { name: 'Three' });

    await test.step('scroll-padding-top', async () => {
      // Below the padding, so not reached yet.
      await page.locator('#two').evaluate((element) => {
        window.scrollTo(0, element.getBoundingClientRect().top + scrollY - 150);
      });

      await expect(one).toHaveAttribute('aria-current', 'true');

      await page.locator('#two').evaluate((element) => {
        element.scrollIntoView();
      });

      await expect(two).toHaveAttribute('aria-current', 'true');
    });

    await test.step('scroll-margin-top', async () => {
      await page.locator('#three').evaluate((element) => {
        window.scrollTo(0, element.getBoundingClientRect().top + scrollY - 175);
      });

      await expect(two).toHaveAttribute('aria-current', 'true');

      await page.locator('#three').evaluate((element) => {
        element.scrollIntoView();
      });

      await expect(three).toHaveAttribute('aria-current', 'true');
    });
  },
);

test(
  'takes a `scroll-padding-top` percentage into account',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<style>
            html {
              scroll-padding-top: 50%;
            }
          </style>

          <slab-table-of-contents>
            <a href="#one">One</a>
            <a href="#two">Two</a>
          </slab-table-of-contents>

          <h2 id="one">One</h2>
          <p style="block-size: 2000px">…</p>
          <h2 id="two">Two</h2>
          <p style="block-size: 2000px">…</p>`,
    );

    const two = page.getByRole('link', { name: 'Two' });

    // A little above the middle of the viewport.
    await page.locator('#two').evaluate((element) => {
      window.scrollTo(
        0,
        element.getBoundingClientRect().top + scrollY - innerHeight / 2 + 20,
      );
    });

    await expect(two).toHaveAttribute('aria-current', 'true');

    // A little below it.
    await page.locator('#two').evaluate((element) => {
      window.scrollTo(
        0,
        element.getBoundingClientRect().top + scrollY - innerHeight / 2 - 20,
      );
    });

    await expect(page.getByRole('link', { name: 'One' })).toHaveAttribute(
      'aria-current',
      'true',
    );
  },
);

test(
  'follows sections in a scroller of their own',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-table-of-contents>
            <a href="#one">One</a>
            <a href="#two">Two</a>
            <a href="#three">Three</a>
          </slab-table-of-contents>

          <div
            id="scroller"
            style="block-size: 300px; margin-block-start: 100px; overflow-y: auto; scroll-padding-top: 10px;"
          >
            <div style="overflow-y: scroll">
              <h2 id="one">One</h2>
              <p style="block-size: 1000px">…</p>
              <h2 id="two">Two</h2>
              <p style="block-size: 1000px">…</p>
              <h2 id="three">Three</h2>
              <p>…</p>
            </div>
          </div>`,
    );

    const scroller = page.locator('#scroller');

    await page.locator('#two').evaluate((element) => {
      element.scrollIntoView();
    });

    await expect(page.getByRole('link', { name: 'Two' })).toHaveAttribute(
      'aria-current',
      'true',
    );

    await scroller.evaluate((element) => {
      element.scrollTop = element.scrollHeight;
    });

    await expect(page.getByRole('link', { name: 'Three' })).toHaveAttribute(
      'aria-current',
      'true',
    );
  },
);

test(
  'only follows links to sections on this page that can be read',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-table-of-contents>
            <span>Not a link</span>
            <a href="/">No hash</a>
            <a href="/elsewhere#one">Another page</a>
            <a href="#100%">Malformed</a>
            <a href="#hidden">Hidden</a>
            <a href="#one">One</a>
          </slab-table-of-contents>

          <h2 hidden id="hidden">Hidden</h2>
          <h3 id="one">One</h3>`,
    );

    const host = page.locator('slab-table-of-contents');

    await expect(page.getByRole('link', { name: 'One' })).toHaveAttribute(
      'aria-current',
      'true',
    );

    await expect(host.locator('[part~="current"]')).toHaveCount(1);
    await expect(host.locator('[part~="sublist"]')).toHaveCount(0);
  },
);

test(
  'marks nothing without a section it can read',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-table-of-contents>
          <a href="#missing">Missing</a>
        </slab-table-of-contents>`,
    );

    await expect(page.getByRole('listitem')).toHaveCount(1);

    await expect(page.getByRole('link')).not.toHaveAttribute('aria-current');
  },
);

test(
  'follows links that are added, removed, reordered and changed',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-table-of-contents>
            <a href="#one">One</a>
            <a href="#two">Two</a>
          </slab-table-of-contents>

          <h2 id="one">One</h2>
          <h3 id="two">Two</h3>
          <h3 id="three">Three</h3>`,
    );

    const host = page.locator('slab-table-of-contents');

    await test.step('added', async () => {
      await host.evaluate((element) => {
        const link = document.createElement('a');
        link.href = '#three';
        link.textContent = 'Three';
        element.append(link);
      });

      await expect(host).toMatchAriaSnapshot(`
        - list:
          - listitem:
            - link "One"
            - list:
              - listitem:
                - link "Two"
              - listitem:
                - link "Three"
      `);
    });

    await test.step('reordered', async () => {
      await host.evaluate((element) => {
        const first = element.firstElementChild;

        if (first) {
          element.append(first);
        }
      });

      await expect(host).toMatchAriaSnapshot(`
        - list:
          - listitem:
            - link "Two"
          - listitem:
            - link "Three"
          - listitem:
            - link "One"
      `);
    });

    await test.step('changed', async () => {
      await page.getByRole('link', { name: 'One' }).evaluate((element) => {
        element.setAttribute('href', '#missing');
      });

      await expect(page.getByRole('link', { name: 'One' })).not.toHaveAttribute(
        'aria-current',
      );

      await expect(page.getByRole('link', { name: 'Two' })).toHaveAttribute(
        'aria-current',
        'true',
      );
    });

    await test.step('removed', async () => {
      await host.evaluate((element) => {
        element.firstElementChild?.remove();
      });

      await expect(page.getByRole('listitem')).toHaveCount(2);

      await expect(page.getByRole('link', { name: 'Three' })).toHaveAttribute(
        'aria-current',
        'true',
      );

      const count = await host.evaluate<number, void, TableOfContents>(
        (element) => element.items.length,
      );

      expect(count).toBe(2);
    });
  },
);

test(
  'follows sections that move without a scroll',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-table-of-contents>
            <a href="#one">One</a>
          </slab-table-of-contents>

          <div id="above"></div>
          <h2 id="one">One</h2>`,
    );

    const link = page.getByRole('link', { name: 'One' });

    await expect(link).toHaveAttribute('aria-current', 'true');

    // Pushed out of view, as an image that loads above it would.
    await page.locator('#above').evaluate((element) => {
      element.style.blockSize = '2000px';
    });

    await expect(link).not.toHaveAttribute('aria-current');
  },
);

test(
  'stops following the page while disconnected',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<div id="container">
            <slab-table-of-contents>
              <a href="#one">One</a>
              <a href="#two">Two</a>
            </slab-table-of-contents>
          </div>

          <h2 id="one">One</h2>
          <p style="block-size: 2000px">…</p>
          <h2 id="two">Two</h2>
          <p style="block-size: 2000px">…</p>`,
    );

    const host = page.locator('slab-table-of-contents');

    const marked = await host.evaluate(async (element) => {
      // A scroll first, so a frame can be waiting when it's removed.
      document.querySelector('#two')?.scrollIntoView();
      element.remove();
      Object.assign(window, { removed: element });

      // A frame or two for anything still listening.
      await new Promise((resolve) => {
        requestAnimationFrame(() => requestAnimationFrame(resolve));
      });

      return element.querySelector('[aria-current]')?.textContent;
    });

    expect(marked).toBe('One');

    await page.evaluate(() => {
      const { removed } = window as typeof window & { removed: Element };

      document.querySelector('#container')?.append(removed);
    });

    await expect(page.getByRole('link', { name: 'Two' })).toHaveAttribute(
      'aria-current',
      'true',
    );
  },
);

test(
  'lets the browser match the current link with `:target-current` where it can',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-table-of-contents>
            <a href="#one">One</a>
            <a href="#two">Two</a>
          </slab-table-of-contents>

          <h2 id="one">One</h2>
          <p style="block-size: 2000px">…</p>
          <h2 id="two">Two</h2>
          <p style="block-size: 2000px">…</p>`,
    );

    const two = page.getByRole('link', { name: 'Two' });

    await page.locator('#two').evaluate((element) => {
      element.scrollIntoView();
    });

    await expect(two).toHaveAttribute('aria-current', 'true');

    // Only where `scroll-target-group` is supported, which is Chromium today.
    // Elsewhere, `aria-current` is all there is.
    await expect
      .poll(() =>
        two.evaluate(
          (element) =>
            !CSS.supports('scroll-target-group: auto') ||
            element.matches(':target-current'),
        ),
      )
      .toBe(true);
  },
);

test(
  'moves the `current` part with its link when links swap places',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () => html`
        <slab-table-of-contents>
          <a href="#one">One</a>
          <a href="#two">Two</a>
        </slab-table-of-contents>
        <h2 id="one">One</h2>
        <h2 id="two" style="margin-block: 200vh">Two</h2>
      `,
    );

    const current = page.locator('[part~="current"]');
    const one = page.getByRole('link', { name: 'One' });

    await page.evaluate(() => {
      scrollTo(0, 60);
    });

    await expect(one).toHaveAttribute('aria-current', 'true');

    await expect(page.locator('li').first()).toHaveAttribute(
      'part',
      'item current',
    );

    await one.evaluate((link) => {
      link.parentElement?.append(link);
    });

    await expect(current).toHaveCount(1);

    await expect(page.locator('li').last()).toHaveAttribute(
      'part',
      'item current',
    );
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
      const tableOfContentsPath = '/src/table-of-contents.ts';

      const { default: TableOfContents } = (await import(
        tableOfContentsPath
      )) as {
        default: CustomElementConstructor;
      };

      window.customElements.define(
        'acme-table-of-contents',
        class extends TableOfContents {},
      );

      document.body.innerHTML = `<acme-table-of-contents><a href='#one'>One</a></acme-table-of-contents><h2 id='one'>One</h2>`;
    });

    await expect(
      page.locator('acme-table-of-contents'),
    ).toBeInTheCustomElementRegistry('acme-table-of-contents');

    await expect(page.getByRole('link', { name: 'One' })).toHaveAttribute(
      'aria-current',
      'true',
    );
  },
);
