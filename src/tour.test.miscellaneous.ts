import { html } from 'lit';
import { expect, test } from './playwright/test.js';
import type Tour from './tour.js';
import type TourStep from './tour.step.js';

test('defines itself', { tag: '@miscellaneous' }, async ({ render, page }) => {
  await render(
    () =>
      html`<slab-tour label="Tour">
        <slab-tour-step>One</slab-tour-step>
      </slab-tour>`,
  );

  await expect(page.locator('slab-tour')).toBeInTheCustomElementRegistry(
    'slab-tour',
  );

  await expect(page.locator('slab-tour-step')).toBeInTheCustomElementRegistry(
    'slab-tour-step',
  );
});

test(
  'is a manual popover, hidden until it opens',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-tour label="Tour">
          <slab-tour-step>One</slab-tour-step>
        </slab-tour>`,
    );

    await expect(page.locator('[data-test="popover"]')).toHaveJSProperty(
      'popover',
      'manual',
    );

    await expect(page.locator('[data-test="popover"]')).toBeHidden();
    await expect(page.locator('[data-test="highlight"]')).toBeHidden();
  },
);

test(
  'opens when `open` is set before it renders',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-tour label="Tour" open>
          <slab-tour-step>One</slab-tour-step>
        </slab-tour>`,
    );

    await expect(page.getByRole('dialog')).toBeVisible();
    await expect(page.getByText('One', { exact: true })).toBeVisible();
  },
);

test(
  'opens and closes when `open` is set',
  { tag: '@miscellaneous' },
  async ({ setProperty, render, page }) => {
    await render(
      () =>
        html`<slab-tour label="Tour">
          <slab-tour-step>One</slab-tour-step>
        </slab-tour>`,
    );

    const host = page.locator('slab-tour');

    await setProperty(host, 'open', true);
    await expect(page.getByRole('dialog')).toBeVisible();
    await expect(host).toHaveAttribute('open');

    await setProperty(host, 'open', false);
    await expect(page.getByRole('dialog')).toBeHidden();
    await expect(host).not.toHaveAttribute('open');
  },
);

test(
  'opens and closes via `show()`, `hide()` and `toggle()`',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-tour label="Tour">
          <slab-tour-step>One</slab-tour-step>
        </slab-tour>`,
    );

    const states = await page
      .locator('slab-tour')
      .evaluate<boolean[], void, Tour>((element) => {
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
        html`<slab-tour label="Tour">
          <slab-tour-step>One</slab-tour-step>
        </slab-tour>`,
    );

    const results = await page
      .locator('slab-tour')
      .evaluate<[boolean, boolean][], void, Tour>((element) => {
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
  "returns from `toggle()` whether it's open before it has rendered",
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(() => html`<slab-tour label="Tour"></slab-tour>`);

    const isOpen = await page.evaluate(() => {
      return document.createElement('slab-tour').toggle();
    });

    expect(isOpen).toBe(true);
  },
);

test(
  'dispatches "beforetoggle" and "toggle", and stays closed when "beforetoggle" is cancelled',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-tour label="Tour">
          <slab-tour-step>One</slab-tour-step>
          <slab-tour-step>Two</slab-tour-step>
        </slab-tour>`,
    );

    const events = await page
      .locator('slab-tour')
      .evaluate<Promise<string[]>, void, Tour>(async (element) => {
        const events: string[] = [];
        let isCancelling = true;

        for (const type of ['beforetoggle', 'toggle']) {
          element.addEventListener(type, (event) => {
            const { bubbles, cancelable, newState, oldState } =
              event as ToggleEvent;

            events.push(
              `${type} ${oldState} ${newState} ${String(cancelable)} ${String(bubbles)}`,
            );

            if (type === 'beforetoggle' && isCancelling) {
              event.preventDefault();
            }
          });
        }

        element.show();
        await element.updateComplete;
        events.push(`open ${String(element.open)}`);

        isCancelling = false;
        element.show();
        await element.updateComplete;
        events.push(`open ${String(element.open)}`);

        // Moving to another step shows the popups again, but the tour doesn't
        // open again.
        element.index = 1;
        await element.updateComplete;

        element.hide();
        await element.updateComplete;
        events.push(`open ${String(element.open)}`);

        return events;
      });

    expect(events).toStrictEqual([
      'beforetoggle closed open true false',
      'open false',
      'beforetoggle closed open true false',
      'toggle closed open false false',
      'open true',
      'beforetoggle open closed false false',
      'toggle open closed false false',
      'open false',
    ]);
  },
);

test(
  "doesn't open without steps",
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(() => html`<slab-tour label="Tour" open></slab-tour>`);

    await expect(page.locator('slab-tour')).not.toHaveAttribute('open');
    await expect(page.locator('[data-test="popover"]')).toBeHidden();
  },
);

test(
  'closes when its steps are all removed',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-tour label="Tour" open>
          <slab-tour-step>One</slab-tour-step>
        </slab-tour>`,
    );

    await expect(page.getByRole('dialog')).toBeVisible();

    await page.locator('slab-tour-step').evaluate((element) => {
      element.remove();
    });

    await expect(page.locator('slab-tour')).not.toHaveAttribute('open');
    await expect(page.locator('[data-test="popover"]')).toBeHidden();
  },
);

test(
  'shows only the current step',
  { tag: '@miscellaneous' },
  async ({ render, setProperty, page }) => {
    await render(
      () =>
        html`<slab-tour label="Tour" open>
          <slab-tour-step>One</slab-tour-step>
          <slab-tour-step style="display: block">Two</slab-tour-step>
          <p>Not a step</p>
        </slab-tour>`,
    );

    await expect(page.getByText('One', { exact: true })).toBeVisible();
    await expect(page.getByText('Two', { exact: true })).toBeHidden();

    await setProperty(page.locator('slab-tour'), 'index', 1);

    await expect(page.getByText('One', { exact: true })).toBeHidden();
    await expect(page.getByText('Two', { exact: true })).toBeVisible();

    const steps = await page
      .locator('slab-tour')
      .evaluate<string[], void, Tour>((element) => {
        return element.steps.map((step) => step.textContent);
      });

    expect(steps).toStrictEqual(['One', 'Two']);
  },
);

test(
  'keeps `index` to a step that exists',
  { tag: '@miscellaneous' },
  async ({ render, setProperty, page }) => {
    await render(
      () =>
        html`<slab-tour label="Tour">
          <slab-tour-step>One</slab-tour-step>
          <slab-tour-step>Two</slab-tour-step>
        </slab-tour>`,
    );

    const host = page.locator('slab-tour');

    await setProperty(host, 'index', 5);
    await expect(host).toHaveJSProperty('index', 1);

    await setProperty(host, 'index', -1);
    await expect(host).toHaveJSProperty('index', 0);

    await setProperty(host, 'index', 1.5);
    await expect(host).toHaveJSProperty('index', 1);

    await setProperty(host, 'index', NaN);
    await expect(host).toHaveJSProperty('index', 0);
  },
);

test(
  "keeps `index` at 0 when there aren't any steps",
  { tag: '@miscellaneous' },
  async ({ render, setProperty, page }) => {
    await render(() => html`<slab-tour label="Tour"></slab-tour>`);

    await setProperty(page.locator('slab-tour'), 'index', 3);
    await expect(page.locator('slab-tour')).toHaveJSProperty('index', 0);
  },
);

test(
  'doesn\'t dispatch "change" when `index` is set',
  { tag: '@miscellaneous' },
  async ({ render, setProperty, page }) => {
    await render(
      () =>
        html`<slab-tour label="Tour" open>
          <slab-tour-step>One</slab-tour-step>
          <slab-tour-step>Two</slab-tour-step>
        </slab-tour>`,
    );

    await expect(page.locator('slab-tour')).not.toDispatchEvents(
      () => setProperty(page.locator('slab-tour'), 'index', 1),
      [{ type: 'change' }],
    );
  },
);

test(
  'is beside the current step’s anchor, with the highlight over it',
  { tag: '@miscellaneous' },
  async ({ render, setProperty, page }) => {
    await render(
      () =>
        html`<div style="padding: 8rem">
            <button id="one">One</button>
            <button id="two" style="margin-inline-start: 16rem">Two</button>
          </div>

          <slab-tour label="Tour" open>
            <slab-tour-step anchor="one">Step one</slab-tour-step>
            <slab-tour-step anchor="two" placement="right" offset="10">
              Step two
            </slab-tour-step>
          </slab-tour>`,
    );

    const popover = page.locator('[data-test="popover"]');
    const highlight = page.locator('[data-test="highlight"]');

    expect(
      await page
        .locator('slab-tour')
        .evaluate((element) => element.matches(':state(anchored)')),
    ).toBe(true);

    let anchor = await page.locator('#one').boundingBox();
    let box = await popover.boundingBox();

    expect(box?.y).toBeCloseTo((anchor?.y ?? 0) + (anchor?.height ?? 0), 0);
    expect(await highlight.boundingBox()).toStrictEqual(anchor);

    await setProperty(page.locator('slab-tour'), 'index', 1);

    anchor = await page.locator('#two').boundingBox();
    box = await popover.boundingBox();

    expect(box?.x).toBeCloseTo((anchor?.x ?? 0) + (anchor?.width ?? 0) + 10, 0);
    expect(await highlight.boundingBox()).toStrictEqual(anchor);
  },
);

test(
  'is in the middle of the viewport when its step has no anchor',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-tour label="Tour" open>
          <slab-tour-step anchor="missing">One</slab-tour-step>
        </slab-tour>`,
    );

    const box = await page.locator('[data-test="popover"]').boundingBox();
    const viewport = page.viewportSize();

    expect((box?.x ?? 0) + (box?.width ?? 0) / 2).toBeCloseTo(
      (viewport?.width ?? 0) / 2,
      0,
    );

    expect((box?.y ?? 0) + (box?.height ?? 0) / 2).toBeCloseTo(
      (viewport?.height ?? 0) / 2,
      0,
    );

    await expect(page.locator('[data-test="highlight"]')).toBeHidden();

    expect(
      await page
        .locator('slab-tour')
        .evaluate((element) => element.matches(':state(anchored)')),
    ).toBe(false);
  },
);

test(
  'moves when its step’s anchor changes',
  { tag: '@miscellaneous' },
  async ({ render, setAttribute, page }) => {
    await render(
      () =>
        html`<button id="one">One</button>
          <button id="two" style="display: block; margin-block-start: 10rem">
            Two
          </button>

          <slab-tour label="Tour" open>
            <slab-tour-step anchor="one">Step</slab-tour-step>
          </slab-tour>`,
    );

    await setAttribute(page.locator('slab-tour-step'), 'anchor', 'two');

    await expect(async () => {
      expect(
        await page.locator('[data-test="highlight"]').boundingBox(),
      ).toStrictEqual(await page.locator('#two').boundingBox());
    }).toPass();
  },
);

test(
  'points at a step’s `anchorElement` over its `anchor`',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<button id="one">One</button>
          <button id="two" style="display: block; margin-block-start: 10rem">
            Two
          </button>

          <slab-tour label="Tour">
            <slab-tour-step anchor="one">Step</slab-tour-step>
          </slab-tour>`,
    );

    const ids = await page.evaluate(async () => {
      const step = document.querySelector('slab-tour-step') as TourStep;
      // A function, so TypeScript doesn't narrow it to what was just set.
      const read = () => step.anchorElement?.id;
      const ids = [read()];

      step.anchorElement = document.querySelector('#two');
      ids.push(read());

      step.anchorElement = null;
      ids.push(read());

      step.anchorElement = document.querySelector('#two');
      await step.updateComplete;
      document.querySelector('slab-tour')?.show();

      return ids;
    });

    expect(ids).toStrictEqual(['one', 'two', 'one']);

    const two = await page.locator('#two').boundingBox();

    expect(
      await page.locator('[data-test="highlight"]').boundingBox(),
    ).toStrictEqual(two);
  },
);

test(
  "has no `anchorElement` when it isn't in a document",
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<button id="one">One</button>
          <slab-tour label="Tour">
            <slab-tour-step anchor="one">Step</slab-tour-step>
          </slab-tour>`,
    );

    const anchor = await page
      .locator('slab-tour-step')
      .evaluate<string | undefined, void, TourStep>((element) => {
        element.remove();
        return element.anchorElement?.id;
      });

    expect(anchor).toBeUndefined();
  },
);

test(
  'scrolls its anchor into view',
  { tag: '@miscellaneous' },
  async ({ render, setProperty, page }) => {
    await render(
      () =>
        html`<button id="one">One</button>
          <button id="two" style="display: block; margin-block-start: 200vh">
            Two
          </button>

          <slab-tour label="Tour" open>
            <slab-tour-step anchor="one">One</slab-tour-step>
            <slab-tour-step anchor="two">Two</slab-tour-step>
          </slab-tour>`,
    );

    await expect(page.locator('#two')).not.toBeInViewport();

    await setProperty(page.locator('slab-tour'), 'index', 1);

    await expect(page.locator('#two')).toBeInViewport();
  },
);

test(
  'matches `:state(first)` and `:state(last)`',
  { tag: '@miscellaneous' },
  async ({ render, setProperty, page }) => {
    await render(
      () =>
        html`<slab-tour label="Tour">
          <slab-tour-step>One</slab-tour-step>
          <slab-tour-step>Two</slab-tour-step>
        </slab-tour>`,
    );

    const host = page.locator('slab-tour');

    expect(
      await host.evaluate((element) => element.matches(':state(first)')),
    ).toBe(true);

    expect(
      await host.evaluate((element) => element.matches(':state(last)')),
    ).toBe(false);

    expect(
      await host.evaluate((element) => element.matches(':state(open)')),
    ).toBe(false);

    await setProperty(host, 'open', true);

    expect(
      await host.evaluate((element) => element.matches(':state(open)')),
    ).toBe(true);

    await setProperty(host, 'index', 1);

    expect(
      await host.evaluate((element) => element.matches(':state(first)')),
    ).toBe(false);

    expect(
      await host.evaluate((element) => element.matches(':state(last)')),
    ).toBe(true);
  },
);

test(
  'takes its buttons’ text from attributes and its progress from `progressLabel`',
  { tag: '@miscellaneous' },
  async ({ render, setProperty, page }) => {
    await render(
      () =>
        html`<slab-tour
          label="Visite"
          back-label="Retour"
          close-label="Fermer"
          done-label="Terminé"
          next-label="Suivant"
          open
        >
          <slab-tour-step>Un</slab-tour-step>
          <slab-tour-step>Deux</slab-tour-step>
        </slab-tour>`,
    );

    await expect(page.getByRole('button', { name: 'Retour' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Fermer' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Suivant' })).toBeVisible();
    await expect(page.getByText('1 of 2')).toBeVisible();

    await page.locator('slab-tour').evaluate<void, void, Tour>((element) => {
      element.progressLabel = (index, total) =>
        `Étape ${String(index + 1)} sur ${String(total)}`;
    });

    await setProperty(page.locator('slab-tour'), 'index', 1);

    await expect(page.getByRole('button', { name: 'Terminé' })).toBeVisible();
    await expect(page.getByText('Étape 2 sur 2')).toBeVisible();
  },
);

test(
  'closes when it is moved',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-tour label="Tour" open
          ><slab-tour-step>One</slab-tour-step></slab-tour
        >`,
    );

    const host = page.locator('slab-tour');

    await expect(host).toHaveJSProperty('open', true);

    await host.evaluate((element) => {
      const section = document.createElement('section');
      document.body.append(section);
      section.append(element);
    });

    await expect(host).toHaveJSProperty('open', false);
  },
);

test(
  'keeps `index` until its steps are added',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(() => html`<slab-tour index="1" label="Label"></slab-tour>`);

    const host = page.locator('slab-tour');

    await host.evaluate(async (element: Tour) => {
      await element.updateComplete;

      element.innerHTML = `
        <slab-tour-step label="One">One</slab-tour-step>
        <slab-tour-step label="Two">Two</slab-tour-step>
      `;
    });

    await expect(page.locator('slab-tour-step').first()).toHaveAttribute(
      'hidden',
    );

    await expect(host).toHaveJSProperty('index', 1);
  },
);

test(
  'returns focus when it closes inside a shadow root',
  { tag: '@miscellaneous' },
  async ({ callMethod, render, page }) => {
    await render(
      () =>
        html`<div id="root">
          <button>Anchor</button
          ><slab-tour label="Tour"
            ><slab-tour-step><button>Inside</button></slab-tour-step></slab-tour
          >
        </div>`,
    );

    await page.locator('#root').evaluate((element) => {
      const children = [...element.childNodes];
      element.attachShadow({ mode: 'open' }).append(...children);
    });

    const host = page.locator('slab-tour');
    const anchor = page.getByRole('button', { name: 'Anchor' });

    await anchor.focus();
    await callMethod(host, 'show');
    await page.getByRole('button', { name: 'Inside' }).focus();
    await callMethod(host, 'hide');
    await expect(anchor).toBeFocused();
  },
);
