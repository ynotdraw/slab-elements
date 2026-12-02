import { html } from 'lit';
import { expect, test } from './playwright/test.js';

interface Logged {
  dropEffect: string;
  target: string;
  type: string;
}

// Records every drag event. Runs in the page, passed to `evaluate()`.
function recordDragEvents() {
  const log: Logged[] = [];

  Object.assign(globalThis, { dragLog: log });

  for (const type of [
    'dragstart',
    'dragenter',
    'dragover',
    'dragleave',
    'drop',
    'dragend',
  ]) {
    document.addEventListener(type, (event) => {
      const { dataTransfer, target } = event as DragEvent;

      log.push({
        dropEffect: dataTransfer?.dropEffect ?? '',
        target:
          target instanceof Element ? (target.getAttribute('label') ?? '') : '',
        type,
      });
    });
  }
}

function getDragEvents() {
  return (globalThis as unknown as { dragLog: Logged[] }).dragLog.map(
    ({ target, type }) => `${type} ${target}`,
  );
}

function getLog() {
  return (globalThis as unknown as { dragLog: Logged[] }).dragLog;
}

// The middle of an element, in the viewport.
function getCenter(locator: import('@playwright/test').Locator) {
  return locator.evaluate((element) => {
    const { height, left, top, width } = element.getBoundingClientRect();
    return { x: left + width / 2, y: top + height / 2 };
  });
}

// The labels of the Drop Zones that match a state.
function getZonesWithState(
  page: import('@playwright/test').Page,
  state: string,
) {
  return page
    .locator('slab-drop-zone')
    .evaluateAll(
      (elements, state) =>
        elements
          .filter((element) => element.matches(`:state(${state})`))
          .map((element) => element.getAttribute('label')),
      state,
    );
}

test('defines itself', { tag: '@miscellaneous' }, async ({ render, page }) => {
  await render(
    () => html`<slab-draggable label="Label">Content</slab-draggable>`,
  );

  await expect(page.locator('slab-draggable')).toBeInTheCustomElementRegistry(
    'slab-draggable',
  );
});

test(
  'throws when `label` is undefined',
  { tag: '@miscellaneous' },
  async ({ render }) => {
    await expect(
      render(() => html`<slab-draggable>Content</slab-draggable>`),
    ).rejects.toThrow();
  },
);

test(
  'carries its label as "text/plain", and what "dragstart" sets',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-draggable label="Pour">Pour</slab-draggable>
          <slab-drop-zone label="Done"></slab-drop-zone>`,
    );

    await page.locator('slab-draggable').evaluate((element) => {
      element.addEventListener('dragstart', (event) => {
        (event as DragEvent).dataTransfer?.setData(
          'application/x-task',
          'pour',
        );
      });
    });

    await page.locator('slab-drop-zone').evaluate((element) => {
      element.addEventListener('drop', (event) => {
        const { dataTransfer } = event as DragEvent;

        Object.assign(globalThis, {
          dropped: [
            dataTransfer?.getData('text/plain'),
            dataTransfer?.getData('application/x-task'),
          ],
        });
      });
    });

    await page.getByRole('button', { name: 'Drag Pour' }).focus();
    await page.keyboard.press('Space');
    await page.keyboard.press('Space');

    expect(
      await page.evaluate(
        () => (globalThis as unknown as { dropped: string[] }).dropped,
      ),
    ).toStrictEqual(['Pour', 'pour']);
  },
);

test(
  'is taken only by the Drop Zones that accept what it carries',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-draggable label="Pour">Pour</slab-draggable>
          <slab-drop-zone label="Any"></slab-drop-zone>
          <slab-drop-zone label="Tasks" accept="application/x-task">
          </slab-drop-zone>
          <slab-drop-zone label="Text" accept="Text/*"></slab-drop-zone>
          <slab-drop-zone label="Either" accept=" image/png , TEXT/PLAIN ">
          </slab-drop-zone>
          <slab-drop-zone label="Images" accept="image/*"></slab-drop-zone>
          <slab-drop-zone label="Empty" accept=" , "></slab-drop-zone>
          <slab-drop-zone label="Disabled" disabled></slab-drop-zone>`,
    );

    await page.getByRole('button', { name: 'Drag Pour' }).focus();
    await page.keyboard.press('Space');

    expect(await getZonesWithState(page, 'droppable')).toStrictEqual([
      'Any',
      'Text',
      'Either',
      'Empty',
    ]);

    expect(
      await page
        .locator('slab-drop-zone[label="Disabled"]')
        .evaluate((element) => element.matches(':state(disabled)')),
    ).toBe(true);

    await page.keyboard.press('Escape');

    expect(await getZonesWithState(page, 'droppable')).toStrictEqual([]);
  },
);

test(
  'is taken only by the Drop Zones whose `drop-effect` its `effectAllowed` allows',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-draggable label="Pour">Pour</slab-draggable>
          <slab-drop-zone label="Move"></slab-drop-zone>
          <slab-drop-zone label="Copy" drop-effect="copy"></slab-drop-zone>
          <slab-drop-zone label="Link" drop-effect="link"></slab-drop-zone>`,
    );

    await page.locator('slab-draggable').evaluate((element) => {
      element.addEventListener('dragstart', (event) => {
        const { dataTransfer } = event as DragEvent;

        if (dataTransfer) {
          // Ignored, as a native `DataTransfer` ignores it.
          dataTransfer.effectAllowed = 'nope' as 'all';
          dataTransfer.dropEffect = 'nope' as 'none';

          dataTransfer.effectAllowed = 'copyLink';
        }
      });
    });

    await page.evaluate(recordDragEvents);

    await page.getByRole('button', { name: 'Drag Pour' }).focus();
    await page.keyboard.press('Space');

    expect(await getZonesWithState(page, 'droppable')).toStrictEqual([
      'Copy',
      'Link',
    ]);

    await page.keyboard.press('Space');

    const log = await page.evaluate(getLog);
    expect(log.at(-1)?.dropEffect).toBe('copy');
  },
);

test(
  'allows every effect when its `effectAllowed` is "all"',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-draggable label="Pour">Pour</slab-draggable>
          <slab-drop-zone label="Move"></slab-drop-zone>
          <slab-drop-zone label="Link" drop-effect="link"></slab-drop-zone>`,
    );

    await page.locator('slab-draggable').evaluate((element) => {
      element.addEventListener('dragstart', (event) => {
        const { dataTransfer } = event as DragEvent;

        if (dataTransfer) {
          dataTransfer.effectAllowed = 'all';
        }
      });
    });

    await page.getByRole('button', { name: 'Drag Pour' }).focus();
    await page.keyboard.press('Space');

    expect(await getZonesWithState(page, 'droppable')).toStrictEqual([
      'Move',
      'Link',
    ]);
  },
);

test(
  'has `:state(grabbed)` while it is picked up',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-draggable label="Pour">Pour</slab-draggable>
          <slab-drop-zone label="Done"></slab-drop-zone>`,
    );

    const draggable = page.locator('slab-draggable');

    await page.getByRole('button', { name: 'Drag Pour' }).focus();
    await page.keyboard.press('Space');

    expect(
      await draggable.evaluate((element) => element.matches(':state(grabbed)')),
    ).toBe(true);

    expect(await getZonesWithState(page, 'over')).toStrictEqual(['Done']);

    await page.keyboard.press('Space');

    expect(
      await draggable.evaluate((element) => element.matches(':state(grabbed)')),
    ).toBe(false);

    expect(await getZonesWithState(page, 'over')).toStrictEqual([]);
  },
);

test(
  'cancels a drag when it is disabled',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-draggable label="Pour">Pour</slab-draggable>
          <slab-drop-zone label="Done"></slab-drop-zone>`,
    );

    await page.evaluate(recordDragEvents);

    await page.getByRole('button', { name: 'Drag Pour' }).focus();
    await page.keyboard.press('Space');

    await page.locator('slab-draggable').evaluate((element) => {
      element.toggleAttribute('disabled', true);
    });

    await expect
      .poll(() => page.evaluate(getDragEvents))
      .toStrictEqual([
        'dragstart Pour',
        'dragenter Done',
        'dragover Done',
        'dragleave Done',
        'dragend Pour',
      ]);
  },
);

test(
  'cancels a drag when it is removed',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-draggable label="Pour">Pour</slab-draggable>
          <slab-drop-zone label="Done"></slab-drop-zone>`,
    );

    await page.evaluate(recordDragEvents);

    // By a pointer, since a keyboard's drag is canceled first by its handle's
    // losing focus.
    const start = await getCenter(
      page.getByRole('button', { name: 'Drag Pour' }),
    );

    await page.mouse.move(start.x, start.y);
    await page.mouse.down();
    await page.mouse.move(start.x + 20, start.y, { steps: 2 });

    // On it, since once it's removed, its events don't reach the document.
    expect(
      await page.locator('slab-draggable').evaluate((element) => {
        let isEnded = false;

        element.addEventListener('dragend', () => {
          isEnded = true;
        });

        element.remove();

        return isEnded;
      }),
    ).toBe(true);

    await page.mouse.up();

    expect(await getZonesWithState(page, 'droppable')).toStrictEqual([]);
  },
);

test(
  'is not dragged by a click on its handle',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-draggable label="Pour">Pour</slab-draggable>
          <slab-drop-zone label="Done"></slab-drop-zone>`,
    );

    await page.evaluate(recordDragEvents);
    await page.getByRole('button', { name: 'Drag Pour' }).click();

    expect(await page.evaluate(getDragEvents)).toStrictEqual([]);
  },
);

test(
  'cancels "touchstart" on its handle so dragging does not scroll the page',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () => html`<slab-draggable label="Pour">Pour</slab-draggable>`,
    );

    expect(
      await page.locator('slab-draggable').evaluate((element) => {
        const event = new Event('touchstart', {
          bubbles: true,
          cancelable: true,
          composed: true,
        });

        element.shadowRoot
          ?.querySelector('[part~="handle"]')
          ?.dispatchEvent(event);

        return event.defaultPrevented;
      }),
    ).toBe(true);
  },
);

test(
  'leaves Drop Zones added during a drag out of it',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-draggable label="Pour">Pour</slab-draggable>
          <slab-drop-zone label="Done"></slab-drop-zone>`,
    );

    await page.getByRole('button', { name: 'Drag Pour' }).focus();
    await page.keyboard.press('Space');

    await page.evaluate(() => {
      const zone = document.createElement('slab-drop-zone');
      zone.label = 'Later';
      document.body.append(zone);
    });

    await page.keyboard.press('ArrowDown');

    expect(await getZonesWithState(page, 'over')).toStrictEqual(['Done']);
  },
);

test(
  'can be styled not to follow the pointer',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<style>
            slab-draggable {
              translate: none;
            }
          </style>
          <slab-draggable label="Pour">Pour</slab-draggable>`,
    );

    const draggable = page.locator('slab-draggable');

    const start = await getCenter(
      page.getByRole('button', { name: 'Drag Pour' }),
    );

    await page.mouse.move(start.x, start.y);
    await page.mouse.down();
    await page.mouse.move(start.x + 20, start.y, { steps: 2 });

    expect(
      await draggable.evaluate((element) => element.matches(':state(grabbed)')),
    ).toBe(true);

    expect(
      await draggable.evaluate(
        (element) => getComputedStyle(element).translate,
      ),
    ).toBe('none');

    await page.mouse.up();
  },
);

test(
  'moves between Drop Zones in the order they are in the page',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-draggable label="Pour">Pour</slab-draggable>
          <slab-drop-zone label="Two"></slab-drop-zone>
          <slab-drop-zone label="Three"></slab-drop-zone>`,
    );

    // Added after the others, but before them in the page.
    await page
      .locator('slab-drop-zone')
      .first()
      .evaluate((element) => {
        const zone = document.createElement('slab-drop-zone');
        zone.label = 'One';
        element.before(zone);
      });

    await page.getByRole('button', { name: 'Drag Pour' }).focus();
    await page.keyboard.press('Space');

    expect(await getZonesWithState(page, 'over')).toStrictEqual(['One']);

    await page.keyboard.press('End');

    expect(await getZonesWithState(page, 'over')).toStrictEqual(['Three']);
  },
);

test(
  'moves to the Drop Zone it is in when that is the only one',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-drop-zone label="To do">
          <slab-draggable label="Pour">Pour</slab-draggable>
        </slab-drop-zone>`,
    );

    await page.getByRole('button', { name: 'Drag Pour' }).focus();
    await page.keyboard.press('Space');

    expect(await getZonesWithState(page, 'over')).toStrictEqual(['To do']);
  },
);
