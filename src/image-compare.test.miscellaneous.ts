import { html } from 'lit';
import { expect, test } from './playwright/test.js';
import { viteUrl } from './playwright/constants.js';

test('defines itself', { tag: '@miscellaneous' }, async ({ render, page }) => {
  await render(
    () =>
      html`<slab-image-compare>
        <div slot="before">Before</div>
        <div slot="after">After</div>
      </slab-image-compare>`,
  );

  await expect(
    page.locator('slab-image-compare'),
  ).toBeInTheCustomElementRegistry('slab-image-compare');
});

test(
  'can be focused programmatically',
  { tag: '@miscellaneous' },
  async ({ callMethod, render, page }) => {
    await render(
      () =>
        html`<slab-image-compare>
          <div slot="before">Before</div>
          <div slot="after">After</div>
        </slab-image-compare>`,
    );

    await callMethod(page.locator('slab-image-compare'), 'focus');

    await expect(page.getByRole('slider')).toBeFocused();
  },
);

// What's under a point is what's seen there, since "before" is clipped by
// `clip-path`, which hit testing follows.
test(
  'shows "before" up to its divider and "after" past it',
  { tag: '@miscellaneous' },
  async ({ render, page, setProperty }) => {
    await render(
      () =>
        html`<style>
            slab-image-compare::part(divider) {
              inline-size: 10px;
            }
          </style>

          <slab-image-compare style="inline-size: 400px" value="25">
            <div slot="before" style="block-size: 200px">Before</div>
            <div slot="after" style="block-size: 200px">After</div>
          </slab-image-compare>`,
    );

    const host = page.locator('slab-image-compare');

    const getTextAt = (x: number, y: number) => {
      return host.evaluate(
        (element, point) => {
          const { left, top } = element.getBoundingClientRect();

          return document.elementFromPoint(left + point.x, top + point.y)
            ?.textContent;
        },
        { x, y },
      );
    };

    expect(await getTextAt(50, 100)).toBe('Before');
    expect(await getTextAt(150, 100)).toBe('After');

    // The divider is centered on its value.
    const box = await page.locator('[data-test="divider"]').boundingBox();
    const hostBox = await host.boundingBox();

    expect((box?.x ?? 0) - (hostBox?.x ?? 0)).toBe(95);
    expect(box?.height).toBe(200);

    await setProperty(host, 'value', 75);

    expect(await getTextAt(250, 100)).toBe('Before');
    expect(await getTextAt(350, 100)).toBe('After');

    await expect(page.locator('[part~="container"]')).toHaveCSS(
      '--image-compare-value',
      '75%',
    );
  },
);

test(
  'shows "before" on the right when right-to-left',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<style>
            slab-image-compare::part(divider) {
              inline-size: 10px;
            }
          </style>

          <slab-image-compare dir="rtl" style="inline-size: 400px" value="25">
            <div slot="before" style="block-size: 200px">Before</div>
            <div slot="after" style="block-size: 200px">After</div>
          </slab-image-compare>`,
    );

    const host = page.locator('slab-image-compare');

    const getTextAt = (x: number) => {
      return host.evaluate((element, x) => {
        const { left, top } = element.getBoundingClientRect();

        return document.elementFromPoint(left + x, top + 100)?.textContent;
      }, x);
    };

    expect(await getTextAt(350)).toBe('Before');
    expect(await getTextAt(250)).toBe('After');

    const box = await page.locator('[data-test="divider"]').boundingBox();
    const hostBox = await host.boundingBox();

    expect((box?.x ?? 0) - (hostBox?.x ?? 0)).toBe(295);
  },
);

test(
  'shows "before" above its divider when `orientation` is "horizontal"',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<style>
            slab-image-compare::part(divider) {
              block-size: 10px;
            }
          </style>

          <slab-image-compare
            orientation="horizontal"
            style="inline-size: 400px"
            value="25"
          >
            <div slot="before" style="block-size: 400px">Before</div>
            <div slot="after" style="block-size: 400px">After</div>
          </slab-image-compare>`,
    );

    const host = page.locator('slab-image-compare');

    const getTextAt = (y: number) => {
      return host.evaluate((element, y) => {
        const { left, top } = element.getBoundingClientRect();

        return document.elementFromPoint(left + 200, top + y)?.textContent;
      }, y);
    };

    expect(await getTextAt(50)).toBe('Before');
    expect(await getTextAt(150)).toBe('After');

    const box = await page.locator('[data-test="divider"]').boundingBox();
    const hostBox = await host.boundingBox();

    expect((box?.y ?? 0) - (hostBox?.y ?? 0)).toBe(95);
    expect(box?.width).toBe(400);
  },
);

test(
  'keeps `value` between 0 and 100',
  { tag: '@miscellaneous' },
  async ({ render, page, setProperty }) => {
    await render(
      () =>
        html`<slab-image-compare value="150">
          <div slot="before">Before</div>
          <div slot="after">After</div>
        </slab-image-compare>`,
    );

    const host = page.locator('slab-image-compare');

    await expect(host).toHaveJSProperty('value', 100);

    await setProperty(host, 'value', -10);

    await expect(host).toHaveJSProperty('value', 0);
  },
);

test(
  'sets a custom state for each of its states',
  { tag: '@miscellaneous' },
  async ({ render, page, setProperty }) => {
    await render(
      () =>
        html`<slab-image-compare disabled style="inline-size: 400px">
          <div slot="before" style="block-size: 200px">Before</div>
          <div slot="after" style="block-size: 200px">After</div>
        </slab-image-compare>`,
    );

    const host = page.locator('slab-image-compare');

    const getStates = () => {
      return host.evaluate((element) => [
        element.matches(':state(disabled)'),
        element.matches(':state(dragging)'),
      ]);
    };

    expect(await getStates()).toStrictEqual([true, false]);

    await setProperty(host, 'disabled', false);

    expect(await getStates()).toStrictEqual([false, false]);

    const box = await host.boundingBox();

    await page.mouse.move((box?.x ?? 0) + 100, (box?.y ?? 0) + 100);
    await page.mouse.down();

    expect(await getStates()).toStrictEqual([false, true]);

    await page.mouse.up();

    expect(await getStates()).toStrictEqual([false, false]);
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
      const path = '/src/image-compare.ts';

      const { default: Component } = (await import(path)) as {
        default: CustomElementConstructor;
      };

      window.customElements.define(
        'acme-image-compare',
        class extends Component {},
      );

      document.body.innerHTML = `<acme-image-compare><div slot='before'>Before</div><div slot='after'>After</div></acme-image-compare>`;
    });

    await expect(
      page.locator('acme-image-compare'),
    ).toBeInTheCustomElementRegistry('acme-image-compare');

    await expect(page.getByRole('slider')).toBeAttached();
  },
);

test(
  'throws when its "before" slot is empty',
  { tag: '@miscellaneous' },
  async ({ render }) => {
    await expect(
      render(
        () =>
          html`<slab-image-compare>
            <div slot="after">After</div>
          </slab-image-compare>`,
      ),
    ).rejects.toThrow();
  },
);

test(
  'throws when its "after" slot is empty',
  { tag: '@miscellaneous' },
  async ({ render }) => {
    await expect(
      render(
        () =>
          html`<slab-image-compare>
            <div slot="before">Before</div>
          </slab-image-compare>`,
      ),
    ).rejects.toThrow();
  },
);

// Safari on iOS can scroll the page while the divider is dragged, despite
// `touch-action: none`, unless "touchstart" is canceled. A plain event stands
// in for a touch, since not every browser here has `TouchEvent`.
test(
  'cancels "touchstart" on its divider so dragging does not scroll the page',
  { tag: '@miscellaneous' },
  async ({ render, page, setProperty }) => {
    await render(
      () =>
        html`<slab-image-compare>
          <div slot="before">Before</div>
          <div slot="after">After</div>
        </slab-image-compare>`,
    );

    const dispatchTouchStart = (selector: string) => {
      return page.locator(selector).evaluate((element) => {
        const event = new Event('touchstart', {
          bubbles: true,
          cancelable: true,
        });

        element.dispatchEvent(event);

        return event.defaultPrevented;
      });
    };

    expect(await dispatchTouchStart('[data-test="divider"]')).toBe(true);

    // Elsewhere, a swipe along the divider still scrolls the page.
    expect(await dispatchTouchStart('[slot="before"]')).toBe(false);

    // Disabled, there's no drag to protect, so a touch scrolls as usual.
    await setProperty(page.locator('slab-image-compare'), 'disabled', true);

    expect(await dispatchTouchStart('[data-test="divider"]')).toBe(false);
  },
);

test(
  'moves its divider when a screenreader adjusts its input',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-image-compare step="20" value="60">
          <div slot="before">Before</div>
          <div slot="after">After</div>
        </slab-image-compare>`,
    );

    const host = page.locator('slab-image-compare');
    const slider = page.getByRole('slider');

    // What a screenreader on a phone does after a swipe up: steps the input
    // and dispatches "input", with no key events.
    const swipeUp = () => {
      return slider.evaluate((element: HTMLInputElement) => {
        element.stepUp();

        element.dispatchEvent(
          new Event('input', { bubbles: true, composed: true }),
        );
      });
    };

    await expect(host).toDispatchEvents(swipeUp, [
      { type: 'input', bubbles: true, cancelable: false, composed: true },
      { type: 'change', bubbles: true, cancelable: false, composed: true },
    ]);

    await expect(host).toHaveJSProperty('value', 80);
    await expect(slider).toHaveValue('80');

    await swipeUp();

    await expect(host).toHaveJSProperty('value', 100);

    // Already as far as it goes.
    await expect(host).not.toDispatchEvents(swipeUp, [
      { type: 'input' },
      { type: 'change' },
    ]);

    await expect(slider).toHaveValue('100');
  },
);

test(
  'reads where its divider is, between steps and rounded',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-image-compare step="10" value="47.4">
          <div slot="before">Before</div>
          <div slot="after">After</div>
        </slab-image-compare>`,
    );

    // A range input snaps its own value to `step`.
    await expect(page.getByRole('slider')).toHaveAttribute(
      'aria-valuetext',
      '47%',
    );
  },
);
