import { html } from 'lit';
import { expect, test } from './playwright/test.js';
import { viteUrl } from './playwright/constants.js';
import type Carousel from './carousel.js';

test('defines itself', { tag: '@miscellaneous' }, async ({ render, page }) => {
  await render(
    () =>
      html`<slab-carousel label="Label">
        <div>One</div>
      </slab-carousel>`,
  );

  await expect(page.locator('slab-carousel')).toBeInTheCustomElementRegistry(
    'slab-carousel',
  );
});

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
      const path = '/src/carousel.ts';

      const { default: Component } = (await import(path)) as {
        default: CustomElementConstructor;
      };

      window.customElements.define('acme-carousel', class extends Component {});

      document.body.innerHTML = `<acme-carousel label="Label"><div>One</div></acme-carousel>`;
    });

    await expect(page.locator('acme-carousel')).toBeInTheCustomElementRegistry(
      'acme-carousel',
    );
  },
);

test(
  'throws when `label` is undefined',
  { tag: '@miscellaneous' },
  async ({ render }) => {
    await expect(
      render(
        () =>
          html`<slab-carousel>
            <div>One</div>
          </slab-carousel>`,
      ),
    ).rejects.toThrow();
  },
);

test(
  'makes each slide as wide as itself',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-carousel label="Label" style="inline-size: 300px">
          <div>One</div>
          <div>Two</div>
        </slab-carousel>`,
    );

    await expect(page.getByText('One')).toHaveCSS('width', '300px');
    await expect(page.getByText('Two')).toHaveCSS('width', '300px');
    await expect(page.getByText('One')).toBeInViewport({ ratio: 1 });
    await expect(page.getByText('Two')).not.toBeInViewport();
  },
);

test(
  'starts on the slide at `index`',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-carousel index="2" label="Label">
          <div>One</div>
          <div>Two</div>
          <div>Three</div>
        </slab-carousel>`,
    );

    await expect(page.getByText('Three')).toBeInViewport({ ratio: 1 });
    await expect(page.getByText('Three')).not.toHaveAttribute('inert');
    await expect(page.getByText('One')).toHaveAttribute('inert');
    await expect(page.getByText('Two')).toHaveAttribute('inert');

    await expect(page.getByRole('button', { name: 'Slide 3' })).toHaveAttribute(
      'aria-current',
      'true',
    );

    await expect(
      page.getByRole('button', { name: 'Next slide' }),
    ).toHaveAttribute('aria-disabled', 'true');
  },
);

test(
  'goes to the slide at `index` when it is set',
  { tag: '@miscellaneous' },
  async ({ render, page, setProperty }) => {
    await render(
      () =>
        html`<slab-carousel label="Label">
          <div>One</div>
          <div>Two</div>
        </slab-carousel>`,
    );

    const host = page.locator('slab-carousel');

    // Not when it's set programmatically, as is the norm.
    await expect(host).not.toDispatchEvents(
      () => setProperty(host, 'index', 1),
      [{ type: 'change' }],
    );

    await expect(page.getByText('Two')).toBeInViewport({ ratio: 1 });
    await expect(page.getByText('One')).toHaveAttribute('inert');
  },
);

test(
  'keeps `index` to a slide that exists',
  { tag: '@miscellaneous' },
  async ({ render, page, setProperty }) => {
    await render(
      () =>
        html`<slab-carousel index="5" label="Label">
          <div>One</div>
          <div>Two</div>
        </slab-carousel>`,
    );

    const host = page.locator('slab-carousel');

    await expect(host).toHaveJSProperty('index', 1);

    await setProperty(host, 'index', -1);
    await expect(host).toHaveJSProperty('index', 0);

    await setProperty(host, 'index', 0.6);
    await expect(host).toHaveJSProperty('index', 1);
  },
);

test(
  'has an `index` of 0 and nothing to go to when it has no slides',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () => html`<slab-carousel index="2" label="Label"></slab-carousel>`,
    );

    await expect(page.locator('slab-carousel')).toHaveJSProperty('index', 0);
    await expect(page.locator('[part~="marker"]')).toHaveCount(0);

    await expect(
      page.getByRole('button', { name: 'Next slide' }),
    ).toHaveAttribute('aria-disabled', 'true');
  },
);

test(
  'follows its slides as they are added and removed',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-carousel label="Label">
          <div>One</div>
          <div>Two</div>
        </slab-carousel>`,
    );

    const host = page.locator('slab-carousel');
    const two = page.getByText('Two');

    await expect(two).toHaveAttribute('aria-label', '2 of 2');
    await expect(two).toHaveAttribute('inert');

    await host.evaluate((element) => {
      const slide = document.createElement('div');
      slide.textContent = 'Three';
      element.append(slide);
    });

    await expect(page.locator('[part~="marker"]')).toHaveCount(3);
    await expect(two).toHaveAttribute('aria-label', '2 of 3');

    await expect(page.getByText('Three')).toHaveAttribute(
      'aria-label',
      '3 of 3',
    );

    await expect(page.getByText('Three')).toHaveAttribute('inert');

    // A removed slide is left as it was before it was a slide, other than its
    // role.
    const removed = await host.evaluate((element) => {
      const slide = element.querySelector(':scope > :nth-child(2)');

      if (!slide) {
        throw new Error('Expected a second slide.');
      }

      document.body.append(slide);

      return new Promise<boolean[]>((resolve) => {
        setTimeout(() => {
          resolve([
            slide.hasAttribute('aria-label'),
            slide.hasAttribute('inert'),
          ]);
        }, 0);
      });
    });

    expect(removed).toStrictEqual([false, false]);
    await expect(page.locator('[part~="marker"]')).toHaveCount(2);

    await expect(page.getByText('Three')).toHaveAttribute(
      'aria-label',
      '2 of 2',
    );
  },
);

test(
  'leaves `inert` on a slide that has it of its own',
  { tag: '@miscellaneous' },
  async ({ render, page, setProperty }) => {
    await render(
      () =>
        html`<slab-carousel label="Label">
          <div>One</div>
          <div inert>Two</div>
        </slab-carousel>`,
    );

    await setProperty(page.locator('slab-carousel'), 'index', 1);

    await expect(page.getByText('Two')).toBeInViewport({ ratio: 1 });

    // Still, once the slides have come to rest.
    await page.evaluate(
      () => new Promise((resolve) => setTimeout(resolve, 500)),
    );

    await expect(page.getByText('Two')).toHaveAttribute('inert');
  },
);

// As on a busy page, where a smooth scroll can start after the slides have
// had time to come to rest where they were.
test(
  'keeps `index` when its slides are slow to scroll',
  { tag: '@miscellaneous' },
  async ({ render, page, setProperty }) => {
    await render(
      () =>
        html`<slab-carousel label="Label">
          <div>One</div>
          <div>Two</div>
        </slab-carousel>`,
    );

    const host = page.locator('slab-carousel');

    await host.evaluate((element) => {
      const slides = element.shadowRoot?.querySelector('[part="slides"]');

      if (!(slides instanceof HTMLElement)) {
        throw new TypeError('Expected the slides.');
      }

      const scrollTo = slides.scrollTo.bind(slides);

      slides.scrollTo = (...parameters: unknown[]) => {
        setTimeout(() => {
          scrollTo(...(parameters as [ScrollToOptions]));
        }, 300);
      };
    });

    await setProperty(host, 'index', 1);

    await page.evaluate(
      () => new Promise((resolve) => setTimeout(resolve, 200)),
    );

    await expect(host).toHaveJSProperty('index', 1);
    await expect(page.getByText('Two')).toBeInViewport({ ratio: 1 });
    await expect(host).toHaveJSProperty('index', 1);
  },
);

test(
  'keeps `index` when it is hidden',
  { tag: '@miscellaneous' },
  async ({ render, page, setProperty }) => {
    await render(
      () =>
        html`<div hidden>
          <slab-carousel index="1" label="Label">
            <div>One</div>
            <div>Two</div>
          </slab-carousel>
        </div>`,
    );

    const host = page.locator('slab-carousel');

    // Where every slide has no size, so is as near as any other.
    await setProperty(host, 'index', 1);

    await page.evaluate(
      () => new Promise((resolve) => setTimeout(resolve, 300)),
    );

    await expect(host).toHaveJSProperty('index', 1);
  },
);

test(
  'goes to slides in a right-to-left carousel',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-carousel dir="rtl" label="Label" style="inline-size: 300px">
          <div style="block-size: 100px">One</div>
          <div style="block-size: 100px">Two</div>
          <div style="block-size: 100px">Three</div>
        </slab-carousel>`,
    );

    const host = page.locator('slab-carousel');

    await page.getByRole('button', { name: 'Slide 3' }).click();

    await expect(page.getByText('Three', { exact: true })).toBeInViewport({
      ratio: 1,
    });

    await expect(host).toHaveJSProperty('index', 2);

    // Scrolled the other way, which is backward in right-to-left.
    await page.getByText('Three', { exact: true }).hover();
    await page.mouse.wheel(300, 0);

    await expect(host).toHaveJSProperty('index', 1);

    await expect(page.getByText('Two', { exact: true })).toBeInViewport({
      ratio: 1,
    });
  },
);

test(
  'rotates its slides every `interval` when `autoplay` is set',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-carousel autoplay interval="200" label="Label">
          <div>One</div>
          <div>Two</div>
        </slab-carousel>`,
    );

    const host = page.locator('slab-carousel');

    // Wrapping at the end.
    await expect(host).toHaveJSProperty('index', 1);
    await expect(host).toHaveJSProperty('index', 0);

    expect(
      await host.evaluate((element) => element.matches(':state(rotating)')),
    ).toBe(true);

    // Not `toDispatchEvents()`, which waits long enough for several.
    const event = await host.evaluate(
      (element) =>
        new Promise<Pick<Event, 'bubbles' | 'composed'>>((resolve) => {
          element.addEventListener(
            'change',
            ({ bubbles, composed }) => {
              resolve({ bubbles, composed });
            },
            { once: true },
          );
        }),
    );

    expect(event).toStrictEqual({ bubbles: true, composed: true });
  },
);

test(
  'stops and starts rotating via its rotation button',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-carousel autoplay interval="200" label="Label">
          <div>One</div>
          <div>Two</div>
        </slab-carousel>`,
    );

    const host = page.locator('slab-carousel');

    await page.getByRole('button', { name: 'Stop slide rotation' }).click();

    expect(
      await host.evaluate((element) => element.matches(':state(rotating)')),
    ).toBe(false);

    const index = await host.evaluate<number, void, Carousel>(
      (element) => element.index,
    );

    // Not even once the pointer leaves.
    await page.mouse.move(0, 0);

    await page.evaluate(
      () => new Promise((resolve) => setTimeout(resolve, 500)),
    );

    await expect(host).toHaveJSProperty('index', index);

    // Straight away when started, though the pointer and focus are on the
    // button.
    await page.getByRole('button', { name: 'Start slide rotation' }).click();
    await expect(host).toHaveJSProperty('index', (index + 1) % 2);
  },
);

test(
  'pauses rotation while hovered',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-carousel autoplay interval="200" label="Label">
          <div>One</div>
          <div>Two</div>
        </slab-carousel>`,
    );

    const host = page.locator('slab-carousel');

    // The slides rather than a slide, which can still be scrolling into view
    // when rotation is this quick, so never stable enough to hover.
    await page.getByTestId('slides').hover();

    // It may have rotated once already on a slow machine, before it was
    // hovered. What matters is that it doesn't move from there.
    const index = await host.evaluate<number, void, Carousel>(
      (element) => element.index,
    );

    await page.evaluate(
      () => new Promise((resolve) => setTimeout(resolve, 500)),
    );

    await expect(host).toHaveJSProperty('index', index);

    await page.mouse.move(0, 0);
    await expect(host).toHaveJSProperty('index', (index + 1) % 2);
  },
);

test(
  'stops rotating once focused',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-carousel autoplay interval="200" label="Label">
            <div>One</div>
            <div>Two</div>
          </slab-carousel>
          <button>After</button>`,
    );

    const host = page.locator('slab-carousel');

    await page.getByRole('button', { name: 'Next slide' }).focus();

    // It may have rotated once already on a slow machine, before it was
    // focused. What matters is that it doesn't move from there.
    const index = await host.evaluate<number, void, Carousel>(
      (element) => element.index,
    );

    // Stopped, as the APG's carousel is, so it doesn't start again once focus
    // leaves.
    await expect(
      page.getByRole('button', { name: 'Start slide rotation' }),
    ).toBeVisible();

    await page.getByRole('button', { name: 'After' }).focus();

    await page.evaluate(
      () => new Promise((resolve) => setTimeout(resolve, 500)),
    );

    await expect(host).toHaveJSProperty('index', index);

    await page.getByRole('button', { name: 'Start slide rotation' }).click();
    await expect(host).toHaveJSProperty('index', (index + 1) % 2);
  },
);

test(
  'does not rotate when the user prefers reduced motion',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });

    await render(
      () =>
        html`<slab-carousel autoplay interval="200" label="Label">
          <div>One</div>
          <div>Two</div>
        </slab-carousel>`,
    );

    const host = page.locator('slab-carousel');

    await page.evaluate(
      () => new Promise((resolve) => setTimeout(resolve, 500)),
    );

    await expect(host).toHaveJSProperty('index', 0);

    // The user can still start it.
    await page.getByRole('button', { name: 'Start slide rotation' }).click();
    await expect(host).toHaveJSProperty('index', 1);
  },
);

test(
  'keeps rotating while its rotation button is focused',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-carousel autoplay interval="200" label="Label">
          <div>One</div>
          <div>Two</div>
        </slab-carousel>`,
    );

    await page.getByRole('button', { name: 'Stop slide rotation' }).focus();
    await expect(page.locator('slab-carousel')).toHaveJSProperty('index', 1);
  },
);

test(
  'stops rotating when `autoplay` is removed',
  { tag: '@miscellaneous' },
  async ({ removeAttribute, render, page }) => {
    await render(
      () =>
        html`<slab-carousel autoplay interval="200" label="Label">
          <div>One</div>
          <div>Two</div>
        </slab-carousel>`,
    );

    const host = page.locator('slab-carousel');

    await removeAttribute(host, 'autoplay');

    // It may have rotated once already on a slow machine, before `autoplay`
    // was removed. What matters is that it doesn't move from there.
    const index = await host.evaluate(
      (element: HTMLElementTagNameMap['slab-carousel']) => element.index,
    );

    await page.evaluate(
      () => new Promise((resolve) => setTimeout(resolve, 500)),
    );

    await expect(host).toHaveJSProperty('index', index);
    await expect(page.getByTestId('rotation')).toHaveCount(0);
  },
);

test(
  'does not rotate a single slide',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-carousel autoplay interval="100" label="Label">
          <div>One</div>
        </slab-carousel>`,
    );

    await expect(page.locator('slab-carousel')).not.toDispatchEvents(
      () =>
        page.evaluate(() => new Promise((resolve) => setTimeout(resolve, 300))),
      [{ type: 'change' }],
    );
  },
);

test(
  'stops rotating when disconnected',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-carousel autoplay interval="100" label="Label">
          <div>One</div>
          <div>Two</div>
        </slab-carousel>`,
    );

    const count = await page
      .locator('slab-carousel')
      .evaluate<Promise<number>, void, Carousel>(async (element) => {
        let count = 0;

        element.addEventListener('change', () => {
          count += 1;
        });

        element.remove();

        await new Promise((resolve) => setTimeout(resolve, 300));

        return count;
      });

    expect(count).toBe(0);
  },
);

test(
  'keeps `index` until its slides are added',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<style>
            slab-carousel::part(slides) {
              display: flex;
              inline-size: 200px;
              overflow: auto;
            }
            .slide {
              flex: none;
              inline-size: 200px;
            }
          </style>
          <slab-carousel index="2" label="Label"></slab-carousel>`,
    );

    const host = page.locator('slab-carousel');

    await host.evaluate(async (element: Carousel) => {
      await element.updateComplete;

      element.innerHTML = `
        <div class="slide">One</div>
        <div class="slide">Two</div>
        <div class="slide">Three</div>
      `;
    });

    await expect(page.getByText('Three')).toBeInViewport();
    await expect(page.getByText('One')).not.toBeInViewport();
    await expect(host).toHaveJSProperty('index', 2);
  },
);

test(
  'shows its current slide once it is no longer hidden',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<style>
            slab-carousel::part(slides) {
              display: flex;
              inline-size: 200px;
              overflow: auto;
            }
            .slide {
              flex: none;
              inline-size: 200px;
            }
          </style>
          <slab-carousel index="2" label="Label" style="display: none">
            <div class="slide">One</div>
            <div class="slide">Two</div>
            <div class="slide">Three</div>
          </slab-carousel>`,
    );

    const host = page.locator('slab-carousel');

    // Long enough for the slides to have been measured without a size.
    await page.evaluate(
      () =>
        new Promise((resolve) =>
          requestAnimationFrame(() => requestAnimationFrame(resolve)),
        ),
    );

    await host.evaluate((element) => {
      element.style.display = 'block';
    });

    await expect(page.getByText('Three')).toBeInViewport();
    await expect(page.getByText('One')).not.toBeInViewport();
    await expect(host).toHaveJSProperty('index', 2);
  },
);

test(
  'stays on its slide, and keeps rotating, when it is moved',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-carousel
          autoplay
          interval="200"
          label="Label"
          loop
          style="display: block; inline-size: 200px"
        >
          <div style="inline-size: 200px">One</div>
          <div style="inline-size: 200px">Two</div>
          <div style="inline-size: 200px">Three</div>
        </slab-carousel>`,
    );

    const host = page.locator('slab-carousel');

    // Long enough to be moved before it goes on.
    await host.evaluate((element: Carousel) => {
      element.index = 1;
      element.interval = 1000;
    });

    await host.evaluate((element) => {
      const section = document.createElement('section');
      document.body.append(section);
      section.append(element);
    });

    await expect(page.getByText('Two')).toBeInViewport({ ratio: 1 });
    await expect(host).toHaveJSProperty('index', 2);
  },
);

// Safari's VoiceOver doesn't announce slides that scroll in a live region. A
// stand-in for `ariaNotify()` too, since not every browser has one, and a real
// one can't be listened to.
test(
  'announces the slide the user moves to in WebKit',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-carousel label="Label">
          <div>One</div>
          <div>
            <strong>Two</strong>
            <img alt="A slab" />
            <span aria-hidden="true">Hidden</span>
            <span style="display: none">Hidden</span>
            <svg aria-label="An icon" role="img"></svg>
            <svg aria-label="Unnamed below" role="img"></svg>
          </div>
          <img alt="Three" />
          <div aria-label="The last"></div>
        </slab-carousel>`,
    );

    await page.getByRole('img', { name: 'Unnamed below' }).evaluate((icon) => {
      icon.removeAttribute('aria-label');
    });

    await page.evaluate(() => {
      const announcements: string[] = [];

      Object.assign(globalThis, { announcements });

      Object.defineProperty(navigator, 'userAgent', {
        configurable: true,
        value:
          'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Safari/605.1.15',
      });

      Object.defineProperty(Document.prototype, 'ariaNotify', {
        configurable: true,
        value(message: string) {
          announcements.push(message);
        },
      });
    });

    const announcements = () =>
      page.evaluate(
        () =>
          (globalThis as unknown as { announcements: string[] }).announcements,
      );

    const next = page.getByRole('button', { name: 'Next slide' });

    await next.click();
    await next.click();
    await next.click();

    expect(await announcements()).toStrictEqual([
      '2 of 4, Two A slab An icon',
      '3 of 4, Three',
      'The last',
    ]);

    // Setting it isn't the user moving to it.
    await page.locator('slab-carousel').evaluate(async (element: Carousel) => {
      element.index = 1;
      await element.updateComplete;
    });

    await expect(page.getByText('Two')).toBeInViewport({ ratio: 0.9 });

    // Scrolled there, as a swipe does.
    await page.getByTestId('slides').evaluate((element) => {
      element.dispatchEvent(new WheelEvent('wheel'));
      element.scrollTo({ behavior: 'instant', left: 0 });
    });

    await expect
      .poll(announcements)
      .toStrictEqual([
        '2 of 4, Two A slab An icon',
        '3 of 4, Three',
        'The last',
        '1 of 4, One',
      ]);
  },
);

test(
  'does not announce slides in WebKit while rotating',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-carousel autoplay interval="1000" label="Label">
          <div>One</div>
          <div>Two</div>
        </slab-carousel>`,
    );

    await page.evaluate(() => {
      const announcements: string[] = [];

      Object.assign(globalThis, { announcements });

      Object.defineProperty(navigator, 'userAgent', {
        configurable: true,
        value:
          'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Safari/605.1.15',
      });

      Object.defineProperty(Document.prototype, 'ariaNotify', {
        configurable: true,
        value(message: string) {
          announcements.push(message);
        },
      });
    });

    const announcements = () =>
      page.evaluate(
        () =>
          (globalThis as unknown as { announcements: string[] }).announcements,
      );

    await expect(page.locator('slab-carousel')).toHaveJSProperty('index', 1);
    expect(await announcements()).toStrictEqual([]);
  },
);

test(
  'leaves announcing slides to its live region outside WebKit',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-carousel label="Label">
          <div>One</div>
          <div>Two</div>
        </slab-carousel>`,
    );

    await page.evaluate(() => {
      const announcements: string[] = [];

      Object.assign(globalThis, { announcements });

      Object.defineProperty(navigator, 'userAgent', {
        configurable: true,
        value:
          'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/142.0.0.0 Safari/537.36',
      });

      Object.defineProperty(Document.prototype, 'ariaNotify', {
        configurable: true,
        value(message: string) {
          announcements.push(message);
        },
      });
    });

    const announcements = () =>
      page.evaluate(
        () =>
          (globalThis as unknown as { announcements: string[] }).announcements,
      );

    await page.getByRole('button', { name: 'Next slide' }).click();
    await expect(page.locator('slab-carousel')).toHaveJSProperty('index', 1);
    expect(await announcements()).toStrictEqual([]);
  },
);
