import { html } from 'lit';
import { expect, test } from './playwright/test.js';

interface Logged {
  data: string;
  dropEffect: string;
  target: string;
  type: string;
}

// Records every drag event, with what it carried. Runs in the page, passed to
// `evaluate()`.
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
        data: dataTransfer?.getData('text/plain') ?? '',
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
  'drops on a Drop Zone with Space and the arrow keys',
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-drop-zone label="To do">
            <slab-draggable label="Pour">Pour</slab-draggable>
          </slab-drop-zone>
          <slab-drop-zone label="Doing"></slab-drop-zone>
          <slab-drop-zone label="Done"></slab-drop-zone>`,
    );

    await page.evaluate(recordDragEvents);

    const handle = page.getByRole('button', { name: 'Drag Pour' });

    await handle.focus();
    await page.keyboard.press('Space');

    await expect(handle).toHaveAttribute('aria-pressed', 'true');

    // The first it isn't in already.
    expect(await page.evaluate(getDragEvents)).toStrictEqual([
      'dragstart Pour',
      'dragenter Doing',
      'dragover Doing',
    ]);

    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('ArrowDown');

    // At the end, so it stays.
    await page.keyboard.press('ArrowDown');

    await page.keyboard.press('ArrowUp');
    await page.keyboard.press('ArrowRight');

    await expect(page.locator('slab-drop-zone').last()).toDispatchEvents(
      () => page.keyboard.press('Space'),
      [
        {
          type: 'drop',
          bubbles: true,
          cancelable: true,
          composed: true,
          defaultPrevented: false,
          target: '',
        },
      ],
    );

    await expect(handle).toHaveAttribute('aria-pressed', 'false');
    await expect(handle).toBeFocused();

    expect(await page.evaluate(getDragEvents)).toStrictEqual([
      'dragstart Pour',
      'dragenter Doing',
      'dragover Doing',
      'dragenter Done',
      'dragleave Doing',
      'dragover Done',
      'dragenter Doing',
      'dragleave Done',
      'dragover Doing',
      'dragenter Done',
      'dragleave Doing',
      'dragover Done',
      'drop Done',
      'dragend Pour',
    ]);

    const log = await page.evaluate(getLog);

    expect(log.at(-2)).toStrictEqual({
      data: 'Pour',
      dropEffect: 'move',
      target: 'Done',
      type: 'drop',
    });

    expect(log.at(-1)?.dropEffect).toBe('move');
  },
);

test(
  'moves between Drop Zones with Enter, Home, End and the left arrow',
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-draggable label="Pour">Pour</slab-draggable>
          <slab-drop-zone label="One"></slab-drop-zone>
          <slab-drop-zone label="Two"></slab-drop-zone>
          <slab-drop-zone label="Three"></slab-drop-zone>`,
    );

    await page.evaluate(recordAnnouncements);

    await page.getByRole('button', { name: 'Drag Pour' }).focus();
    await page.keyboard.press('Enter');
    await page.keyboard.press('End');
    await page.keyboard.press('ArrowLeft');
    await page.keyboard.press('Home');

    // At the start, so it stays.
    await page.keyboard.press('ArrowLeft');

    await page.keyboard.press('Enter');

    expect(await page.evaluate(getAnnouncements)).toStrictEqual([
      'Pour picked up',
      'Pour over One, 1 of 3',
      'Pour over Three, 3 of 3',
      'Pour over Two, 2 of 3',
      'Pour over One, 1 of 3',
      'Pour dropped on One',
    ]);
  },
);

test('cancels with Escape', { tag: '@keyboard' }, async ({ render, page }) => {
  await render(
    () =>
      html`<slab-draggable label="Pour">Pour</slab-draggable>
        <slab-drop-zone label="Done"></slab-drop-zone>`,
  );

  await page.evaluate(recordDragEvents);
  await page.evaluate(recordAnnouncements);

  const handle = page.getByRole('button', { name: 'Drag Pour' });

  await handle.focus();
  await page.keyboard.press('Space');
  await page.keyboard.press('Escape');

  await expect(handle).toHaveAttribute('aria-pressed', 'false');

  expect(await page.evaluate(getDragEvents)).toStrictEqual([
    'dragstart Pour',
    'dragenter Done',
    'dragover Done',
    'dragleave Done',
    'dragend Pour',
  ]);

  const log = await page.evaluate(getLog);
  expect(log.at(-1)?.dropEffect).toBe('none');

  expect(await page.evaluate(getAnnouncements)).toStrictEqual([
    'Pour picked up',
    'Pour over Done, 1 of 1',
    "Drag canceled. Pour wasn't dropped",
  ]);
});

test(
  'cancels when focus leaves its handle',
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-draggable label="Pour">Pour</slab-draggable>
          <slab-drop-zone label="Done"></slab-drop-zone>
          <button>After</button>`,
    );

    await page.evaluate(recordDragEvents);

    await page.getByRole('button', { name: 'Drag Pour' }).focus();
    await page.keyboard.press('Space');
    await page.keyboard.press('Tab');

    await expect(page.getByRole('button', { name: 'After' })).toBeFocused();

    const events = await page.evaluate(getDragEvents);
    expect(events.at(-1)).toBe('dragend Pour');
  },
);

test(
  'says there is nowhere to drop it when no Drop Zone takes it',
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-draggable label="Pour">Pour</slab-draggable>
          <slab-drop-zone label="Done" accept="application/x-task">
          </slab-drop-zone>`,
    );

    await page.evaluate(recordDragEvents);
    await page.evaluate(recordAnnouncements);

    const handle = page.getByRole('button', { name: 'Drag Pour' });

    await handle.focus();
    await page.keyboard.press('Space');

    await expect(handle).toHaveAttribute('aria-pressed', 'false');

    expect(await page.evaluate(getDragEvents)).toStrictEqual([
      'dragstart Pour',
      'dragend Pour',
    ]);

    expect(await page.evaluate(getAnnouncements)).toStrictEqual([
      'Nowhere to drop Pour',
    ]);
  },
);

test(
  'does not start when "dragstart" is canceled',
  { tag: '@keyboard' },
  async ({ addEventListener, render, page }) => {
    await render(
      () =>
        html`<slab-draggable label="Pour">Pour</slab-draggable>
          <slab-drop-zone label="Done"></slab-drop-zone>`,
    );

    await addEventListener(page.locator('slab-draggable'), 'dragstart', {
      preventDefault: true,
    });

    await page.evaluate(recordDragEvents);

    const handle = page.getByRole('button', { name: 'Drag Pour' });

    await handle.focus();
    await page.keyboard.press('Space');

    await expect(handle).toHaveAttribute('aria-pressed', 'false');

    expect(await page.evaluate(getDragEvents)).toStrictEqual([
      'dragstart Pour',
    ]);

    // A drop zone's own listeners work again.
    expect(
      await page.locator('slab-drop-zone').evaluate((element) => {
        const event = new DragEvent('dragover', {
          bubbles: true,
          cancelable: true,
          dataTransfer: new DataTransfer(),
        });

        element.dispatchEvent(event);
        return event.defaultPrevented;
      }),
    ).toBe(true);
  },
);

test(
  'ignores keys with modifiers, and keys it does not use',
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-draggable label="Pour">Pour</slab-draggable>
          <slab-drop-zone label="One"></slab-drop-zone>
          <slab-drop-zone label="Two"></slab-drop-zone>`,
    );

    const handle = page.getByRole('button', { name: 'Drag Pour' });

    await handle.focus();
    await page.keyboard.press('Shift+Space');

    await expect(handle).toHaveAttribute('aria-pressed', 'false');

    await page.keyboard.press('a');

    await expect(handle).toHaveAttribute('aria-pressed', 'false');

    await page.keyboard.press('Space');
    await page.keyboard.press('a');
    await page.keyboard.press('Control+ArrowDown');

    await expect(handle).toHaveAttribute('aria-pressed', 'true');

    expect(
      await page
        .locator('slab-drop-zone')
        .first()
        .evaluate((element) => element.matches(':state(over)')),
    ).toBe(true);
  },
);

test(
  'puts focus back on its handle when a drop moves it',
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-drop-zone label="To do">
            <slab-draggable label="Pour">Pour</slab-draggable>
          </slab-drop-zone>
          <slab-drop-zone label="Done"></slab-drop-zone>`,
    );

    await page
      .locator('slab-drop-zone')
      .last()
      .evaluate((element) => {
        element.addEventListener('drop', () => {
          const draggable = document.querySelector('slab-draggable');

          if (draggable) {
            element.append(draggable);
          }
        });
      });

    const handle = page.getByRole('button', { name: 'Drag Pour' });

    await handle.focus();
    await page.keyboard.press('Space');
    await page.keyboard.press('Space');

    await expect(
      page.locator('slab-drop-zone').last().locator('slab-draggable'),
    ).toHaveCount(1);

    await expect(handle).toBeFocused();
  },
);

test(
  'takes what screenreaders are told from its label functions',
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-draggable label="Pour">Pour</slab-draggable>
          <slab-draggable label="Set">Set</slab-draggable>
          <slab-drop-zone label="Done" accept="text/plain"></slab-drop-zone>`,
    );

    await page.evaluate(recordAnnouncements);

    await page.locator('slab-draggable').evaluateAll((elements) => {
      for (const element of elements) {
        Object.assign(element, {
          canceledLabel: (label: string) => `canceled ${label}`,
          droppedLabel: (label: string, target: string) =>
            `dropped ${label} ${target}`,
          grabbedLabel: (label: string) => `grabbed ${label}`,
          noDropZonesLabel: (label: string) => `nowhere ${label}`,
          overLabel: (
            label: string,
            target: string,
            position: number,
            total: number,
          ) => `over ${label} ${target} ${position} ${total}`,
        });
      }

      elements[1]?.addEventListener('dragstart', (event) => {
        (event as DragEvent).dataTransfer?.clearData();
      });
    });

    await page.getByRole('button', { name: 'Drag Pour' }).focus();
    await page.keyboard.press('Space');
    await page.keyboard.press('Space');
    await page.keyboard.press('Space');
    await page.keyboard.press('Escape');

    await page.getByRole('button', { name: 'Drag Set' }).focus();
    await page.keyboard.press('Space');

    expect(await page.evaluate(getAnnouncements)).toStrictEqual([
      'grabbed Pour',
      'over Pour Done 1 1',
      'dropped Pour Done',
      'grabbed Pour',
      'over Pour Done 1 1',
      'canceled Pour',
      'nowhere Set',
    ]);
  },
);
