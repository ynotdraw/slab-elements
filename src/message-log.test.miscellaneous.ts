import { html } from 'lit';
import { expect, test } from './playwright/test.js';
import { viteUrl } from './playwright/constants.js';
import type MessageLog from './message-log.js';

// How far the log is from its end, in pixels.
function distanceFromEnd(element: Element) {
  const log = element.shadowRoot?.querySelector('[part~="log"]') as Element;
  return log.scrollHeight - log.scrollTop - log.clientHeight;
}

test('defines itself', { tag: '@miscellaneous' }, async ({ render, page }) => {
  await render(
    () =>
      html`<slab-message-log label="Label">
        <p>One</p>
      </slab-message-log>`,
  );

  await expect(page.locator('slab-message-log')).toBeInTheCustomElementRegistry(
    'slab-message-log',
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
      const path = '/src/message-log.ts';

      const { default: Component } = (await import(path)) as {
        default: CustomElementConstructor;
      };

      window.customElements.define(
        'acme-message-log',
        class extends Component {},
      );

      document.body.innerHTML = `<acme-message-log label="Label"><p>One</p></acme-message-log>`;
    });

    await expect(
      page.locator('acme-message-log'),
    ).toBeInTheCustomElementRegistry('acme-message-log');
  },
);

test(
  'starts at the end, and stays there as messages are added and grow',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-message-log label="Label" style="block-size: 100px">
          <p style="block-size: 300px">One</p>
          <p>Two</p>
        </slab-message-log>`,
    );

    const host = page.locator('slab-message-log');

    await expect.poll(() => host.evaluate(distanceFromEnd)).toBeLessThan(1);

    await expect
      .poll(() => host.evaluate((element) => element.matches(':state(at-end)')))
      .toBe(true);

    await host.evaluate((element) => {
      const message = document.createElement('p');
      message.style.blockSize = '200px';
      message.textContent = 'Three';
      element.append(message);
    });

    await expect.poll(() => host.evaluate(distanceFromEnd)).toBeLessThan(1);

    // A reply streaming in.
    await host.evaluate((element) => {
      const message = element.lastElementChild as HTMLElement;
      message.style.blockSize = '';
      message.style.whiteSpace = 'pre';
      message.textContent = 'Three\n'.repeat(40);
    });

    await expect.poll(() => host.evaluate(distanceFromEnd)).toBeLessThan(1);

    await expect(page.getByRole('button')).toHaveCount(0);
  },
);

test(
  'stays where the user scrolled back to as messages are added',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-message-log label="Label" style="block-size: 100px">
          <p style="block-size: 300px">One</p>
          <p>Two</p>
        </slab-message-log>`,
    );

    const host = page.locator('slab-message-log');

    await expect
      .poll(() =>
        page
          .getByRole('log')
          .evaluate(
            (element) =>
              element.scrollHeight - element.scrollTop - element.clientHeight,
          ),
      )
      .toBeLessThan(1);

    await host.evaluate((element) => {
      element.shadowRoot?.querySelector('[part~="log"]')?.scrollTo(0, 50);
    });

    await expect(page.getByRole('button')).toBeVisible();

    await expect
      .poll(() => host.evaluate((element) => element.matches(':state(at-end)')))
      .toBe(false);

    await host.evaluate((element) => {
      const message = document.createElement('p');
      message.textContent = 'Three';
      element.append(message);
    });

    await expect(page.getByText('Three')).toBeAttached();

    await expect
      .poll(() =>
        host.evaluate(
          (element) =>
            element.shadowRoot?.querySelector('[part~="log"]')?.scrollTop,
        ),
      )
      .toBe(50);

    await host.evaluate((element: MessageLog) => {
      element.scrollToEnd();
    });

    await expect.poll(() => host.evaluate(distanceFromEnd)).toBeLessThan(1);
    await expect(page.getByRole('button')).toHaveCount(0);
  },
);

test(
  'stays at the end when resized',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-message-log label="Label" style="block-size: 200px">
          <p style="block-size: 300px">One</p>
          <p>Two</p>
        </slab-message-log>`,
    );

    const host = page.locator('slab-message-log');

    await expect.poll(() => host.evaluate(distanceFromEnd)).toBeLessThan(1);

    await host.evaluate((element: HTMLElement) => {
      element.style.blockSize = '100px';
    });

    await expect.poll(() => host.evaluate(distanceFromEnd)).toBeLessThan(1);
  },
);

test(
  'stays at the end once moved',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<div>
          <slab-message-log label="Label" style="block-size: 100px">
            <p style="block-size: 300px">One</p>
            <p>Two</p>
          </slab-message-log>
        </div>`,
    );

    const host = page.locator('slab-message-log');

    await host.evaluate((element) => {
      document.body.append(element);

      const message = document.createElement('p');
      message.style.blockSize = '200px';
      message.textContent = 'Three';
      element.append(message);
    });

    await expect(page.getByText('Three')).toBeAttached();
    await expect.poll(() => host.evaluate(distanceFromEnd)).toBeLessThan(1);
  },
);

test(
  'starts at the end when `scrollToEnd()` is called before it renders',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () => html`<slab-message-log label="Label"></slab-message-log>`,
    );

    await page.evaluate(() => {
      const element = document.createElement('slab-message-log') as MessageLog;

      element.label = 'Other';
      element.style.blockSize = '100px';
      element.innerHTML = `<p style="block-size: 300px">One</p><p>Two</p>`;
      element.scrollToEnd();
      document.body.append(element);
    });

    const host = page.locator('slab-message-log[label="Other"]');

    await expect.poll(() => host.evaluate(distanceFromEnd)).toBeLessThan(1);
  },
);

// Safari's VoiceOver doesn't announce content slotted into a live region. A
// stand-in for `ariaNotify()` too, since not every browser has one, and a real
// one can't be listened to.
test(
  'announces new messages from the document in WebKit, once not busy',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-message-log label="Label">
          <p>One</p>
        </slab-message-log>`,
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

    const host = page.locator('slab-message-log');

    await host.evaluate((element) => {
      const message = document.createElement('p');
      message.innerHTML = ' Two, <strong>bold</strong> ';
      element.append(message);
    });

    await expect.poll(announcements).toStrictEqual(['Two, bold']);

    // Messages that are only moved aren't new.
    await host.evaluate((element) => {
      element.prepend(element.lastElementChild as Element);
    });

    // While busy, it waits, and leaves out what was removed meanwhile.
    await host.evaluate(async (element: MessageLog) => {
      element.busy = true;

      const three = document.createElement('p');
      three.textContent = 'Three';

      const four = document.createElement('p');
      four.textContent = 'Four';

      element.append(three, four);
      await element.updateComplete;
      await new Promise((resolve) => requestAnimationFrame(resolve));

      three.textContent = 'Three, streamed';
      four.remove();
    });

    await expect(page.getByText('Three, streamed')).toBeAttached();
    expect(await announcements()).toStrictEqual(['Two, bold']);

    await host.evaluate((element: MessageLog) => {
      element.busy = false;
    });

    await expect
      .poll(announcements)
      .toStrictEqual(['Two, bold', 'Three, streamed']);
  },
);

test(
  'leaves announcing to its log outside WebKit',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-message-log label="Label">
          <p>One</p>
        </slab-message-log>`,
    );

    await page.evaluate(() => {
      const announcements: string[] = [];

      Object.assign(globalThis, { announcements });

      Object.defineProperty(navigator, 'userAgent', {
        configurable: true,
        value:
          'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/142.0.0.0 Safari/537.36',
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

    await page.locator('slab-message-log').evaluate((element) => {
      const message = document.createElement('p');
      message.textContent = 'Two';
      element.append(message);
    });

    await expect(page.getByText('Two')).toBeAttached();

    expect(
      await page.evaluate(
        () =>
          (globalThis as unknown as { announcements: string[] }).announcements,
      ),
    ).toStrictEqual([]);
  },
);

test(
  'leaves the end when scrolled back slowly, a pixel at a time',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-message-log label="Label" style="block-size: 100px">
          <p style="block-size: 300px">One</p>
          <p>Two</p>
        </slab-message-log>`,
    );

    const host = page.locator('slab-message-log');

    await expect.poll(() => host.evaluate(distanceFromEnd)).toBeLessThan(1);

    // A frame between each pixel, so each is a "scroll" event of its own.
    await host.evaluate(async (element) => {
      const log = element.shadowRoot?.querySelector('[part~="log"]') as Element;

      for (let index = 0; index < 5; index++) {
        log.scrollTop -= 1;

        await new Promise((resolve) => {
          log.addEventListener('scroll', resolve, { once: true });
        });
      }
    });

    await expect(page.getByRole('button')).toBeVisible();

    await expect
      .poll(() => host.evaluate((element) => element.matches(':state(at-end)')))
      .toBe(false);
  },
);

test(
  'leaves the end when scrolled back after the user scrolled to it',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-message-log label="Label" style="block-size: 100px">
          <p style="block-size: 300px">One</p>
          <p>Two</p>
        </slab-message-log>`,
    );

    const host = page.locator('slab-message-log');
    const log = page.getByRole('log');

    await expect
      .poll(() =>
        page
          .getByRole('log')
          .evaluate(
            (element) =>
              element.scrollHeight - element.scrollTop - element.clientHeight,
          ),
      )
      .toBeLessThan(1);

    await log.evaluate((element) => {
      element.scrollTo(0, 0);
    });

    await expect(page.getByRole('button')).toBeVisible();

    // Added while scrolled back, so the end is further down than where it
    // last scrolled itself to.
    await host.evaluate((element) => {
      const message = document.createElement('p');
      message.style.blockSize = '300px';
      message.textContent = 'Three';
      element.append(message);
    });

    await log.evaluate((element) => {
      element.scrollTo(0, element.scrollHeight);
    });

    await expect(page.getByRole('button')).toHaveCount(0);

    await log.evaluate((element) => {
      element.scrollTo(0, element.scrollTop - 50);
    });

    await expect(page.getByRole('button')).toBeVisible();
  },
);

test(
  'waits for a finger to lift before scrolling to what was added',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-message-log label="Label" style="block-size: 100px">
          <p style="block-size: 300px">One</p>
          <p>Two</p>
        </slab-message-log>`,
    );

    const host = page.locator('slab-message-log');
    const log = page.getByRole('log');

    await expect.poll(() => host.evaluate(distanceFromEnd)).toBeLessThan(1);

    // Plain events, since not every browser can make touch events.
    await log.evaluate((element) => {
      element.dispatchEvent(new Event('touchstart', { bubbles: true }));
    });

    await host.evaluate((element) => {
      const message = document.createElement('p');
      message.style.blockSize = '200px';
      message.textContent = 'Three';
      element.append(message);
    });

    await expect(page.getByText('Three')).toBeAttached();

    // Long enough for a resize to have been seen and not acted on.
    await host.evaluate(
      () =>
        new Promise((resolve) => {
          requestAnimationFrame(() => requestAnimationFrame(resolve));
        }),
    );

    expect(await host.evaluate(distanceFromEnd)).toBeGreaterThan(100);

    await log.evaluate((element) => {
      element.dispatchEvent(new Event('touchend', { bubbles: true }));
    });

    await expect.poll(() => host.evaluate(distanceFromEnd)).toBeLessThan(1);
  },
);

test(
  'keeps its button hidden at the end, even when styled to show',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<style>
            slab-message-log::part(button) {
              display: block;
            }
          </style>
          <slab-message-log label="Label" style="block-size: 100px">
            <p style="block-size: 300px">One</p>
          </slab-message-log>`,
    );

    const host = page.locator('slab-message-log');

    await expect.poll(() => host.evaluate(distanceFromEnd)).toBeLessThan(1);
    await expect(page.getByRole('button')).toBeHidden();

    // The same button throughout, shown and hidden rather than added and
    // removed, since adding it during the user's first scroll makes iOS hold
    // that scroll.
    const button = await host.evaluateHandle(
      (element) =>
        element.shadowRoot?.querySelector('[part~="button"]') as Element,
    );

    await host.evaluate((element) => {
      element.shadowRoot?.querySelector('[part~="log"]')?.scrollTo(0, 50);
    });

    await expect(page.getByRole('button')).toBeVisible();

    expect(
      await host.evaluate(
        (element, original) =>
          element.shadowRoot?.querySelector('[part~="button"]') === original,
        button,
      ),
    ).toBe(true);
  },
);
