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

// Each event once, in the order it first came, since "dragover" comes with
// every move.
function getDragEvents() {
  const events = (globalThis as unknown as { dragLog: Logged[] }).dragLog.map(
    ({ target, type }) => `${type} ${target}`,
  );

  return events.filter((event, index) => events[index - 1] !== event);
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

// The middle of an element, in the viewport.
function getCenter(locator: import('@playwright/test').Locator) {
  return locator.evaluate((element) => {
    const { height, left, top, width } = element.getBoundingClientRect();
    return { x: left + width / 2, y: top + height / 2 };
  });
}

function isGrabbed(locator: import('@playwright/test').Locator) {
  return locator.evaluate((element) => element.matches(':state(grabbed)'));
}

test(
  'drops on a Drop Zone when its handle is dragged there',
  { tag: '@mouse' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<div style="display: flex; gap: 2rem">
          <slab-drop-zone label="To do" style="block-size: 10rem; flex: 1">
            <slab-draggable label="Pour">Pour</slab-draggable>
          </slab-drop-zone>
          <slab-drop-zone label="Done" style="block-size: 10rem; flex: 1">
          </slab-drop-zone>
        </div>`,
    );

    await page.evaluate(recordDragEvents);
    await page.evaluate(recordAnnouncements);

    const draggable = page.locator('slab-draggable');
    const handle = page.getByRole('button', { name: 'Drag Pour' });
    const done = page.locator('slab-drop-zone').last();
    const start = await getCenter(handle);
    const end = await getCenter(done);

    await page.mouse.move(start.x, start.y);
    await page.mouse.down();

    await expect(handle).toBeFocused();

    // A press isn't a drag until it moves.
    expect(await isGrabbed(draggable)).toBe(false);

    await page.mouse.move(start.x + 2, start.y);

    expect(await isGrabbed(draggable)).toBe(false);

    await page.mouse.move(start.x + 10, start.y);

    expect(await isGrabbed(draggable)).toBe(true);
    await expect(handle).toHaveAttribute('aria-pressed', 'true');

    // It follows the pointer.
    expect(
      await draggable.evaluate(
        (element) => getComputedStyle(element).translate,
      ),
    ).toBe('10px');

    await page.mouse.move(end.x, end.y, { steps: 5 });

    expect(
      await done.evaluate((element) => element.matches(':state(over)')),
    ).toBe(true);

    await page.mouse.up();

    expect(await isGrabbed(draggable)).toBe(false);

    expect(
      await draggable.evaluate(
        (element) => getComputedStyle(element).translate,
      ),
    ).toBe('none');

    expect(
      await done.evaluate((element) => element.matches(':state(over)')),
    ).toBe(false);

    expect(await page.evaluate(getDragEvents)).toStrictEqual([
      'dragstart Pour',
      'dragenter To do',
      'dragover To do',
      'dragenter Done',
      'dragleave To do',
      'dragover Done',
      'drop Done',
      'dragend Pour',
    ]);

    const log = await page.evaluate(getLog);
    expect(log.at(-1)?.dropEffect).toBe('move');

    // Picking up and moving aren't told for a pointer, since the user sees
    // them.
    expect(await page.evaluate(getAnnouncements)).toStrictEqual([
      'Pour dropped on Done',
    ]);
  },
);

test(
  'drops on the innermost Drop Zone under the pointer',
  { tag: '@mouse' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-draggable label="Pour">Pour</slab-draggable>
          <slab-drop-zone label="Outer" style="padding: 3rem">
            <slab-drop-zone label="Inner" style="block-size: 3rem">
            </slab-drop-zone>
          </slab-drop-zone>`,
    );

    await page.evaluate(recordDragEvents);

    const start = await getCenter(
      page.getByRole('button', { name: 'Drag Pour' }),
    );

    const end = await getCenter(page.locator('slab-drop-zone').last());

    await page.mouse.move(start.x, start.y);
    await page.mouse.down();
    await page.mouse.move(end.x, end.y, { steps: 5 });
    await page.mouse.up();

    const events = await page.evaluate(getDragEvents);
    expect(events.at(-2)).toBe('drop Inner');
  },
);

test(
  'cancels when dropped on nothing',
  { tag: '@mouse' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-draggable label="Pour">Pour</slab-draggable>
          <slab-drop-zone label="Done" style="block-size: 3rem">
          </slab-drop-zone>`,
    );

    await page.evaluate(recordDragEvents);
    await page.evaluate(recordAnnouncements);

    const start = await getCenter(
      page.getByRole('button', { name: 'Drag Pour' }),
    );

    await page.mouse.move(start.x, start.y);
    await page.mouse.down();
    await page.mouse.move(start.x + 20, start.y, { steps: 2 });
    await page.mouse.up();

    expect(await page.evaluate(getDragEvents)).toStrictEqual([
      'dragstart Pour',
      'dragend Pour',
    ]);

    const log = await page.evaluate(getLog);
    expect(log.at(-1)?.dropEffect).toBe('none');

    expect(await page.evaluate(getAnnouncements)).toStrictEqual([
      "Drag canceled. Pour wasn't dropped",
    ]);
  },
);

test(
  'cancels a drag on Escape',
  { tag: '@mouse' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-draggable label="Pour">Pour</slab-draggable>
          <slab-drop-zone label="Done" style="block-size: 3rem">
          </slab-drop-zone>`,
    );

    await page.evaluate(recordDragEvents);

    const draggable = page.locator('slab-draggable');

    const start = await getCenter(
      page.getByRole('button', { name: 'Drag Pour' }),
    );

    const end = await getCenter(page.locator('slab-drop-zone'));

    await page.mouse.move(start.x, start.y);
    await page.mouse.down();
    await page.mouse.move(end.x, end.y, { steps: 5 });

    // Only Escape, while a pointer drags it.
    await page.keyboard.press('Space');

    expect(await isGrabbed(draggable)).toBe(true);

    await page.keyboard.press('Escape');

    expect(await isGrabbed(draggable)).toBe(false);

    await page.mouse.up();

    expect(await page.evaluate(getDragEvents)).toStrictEqual([
      'dragstart Pour',
      'dragenter Done',
      'dragover Done',
      'dragleave Done',
      'dragend Pour',
    ]);
  },
);

test(
  'does not drag with a button other than the primary one, or while disabled',
  { tag: '@mouse' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-draggable label="Pour">Pour</slab-draggable>
          <slab-draggable label="Set" disabled>Set</slab-draggable>`,
    );

    await page.evaluate(recordDragEvents);

    const start = await getCenter(
      page.getByRole('button', { name: 'Drag Pour' }),
    );

    await page.mouse.move(start.x, start.y);
    await page.mouse.down({ button: 'right' });
    await page.mouse.move(start.x + 20, start.y, { steps: 2 });
    await page.mouse.up({ button: 'right' });

    // Its handle is disabled, so it's dispatched on the host directly.
    await page
      .locator('slab-draggable')
      .last()
      .evaluate((element) => {
        element.shadowRoot
          ?.querySelector('[part~="handle"]')
          ?.dispatchEvent(
            new PointerEvent('pointerdown', { bubbles: true, button: 0 }),
          );
      });

    expect(await page.evaluate(getDragEvents)).toStrictEqual([]);
  },
);

test(
  'does not drag from its content',
  { tag: '@mouse' },
  async ({ render, page }) => {
    await render(
      () => html`<slab-draggable label="Pour">Pour</slab-draggable>`,
    );

    await page.evaluate(recordDragEvents);

    const start = await getCenter(page.getByText('Pour'));

    await page.mouse.move(start.x, start.y);
    await page.mouse.down();
    await page.mouse.move(start.x + 20, start.y, { steps: 2 });
    await page.mouse.up();

    expect(await page.evaluate(getDragEvents)).toStrictEqual([]);
  },
);

test(
  'does not drag when "dragstart" is canceled',
  { tag: '@mouse' },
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

    const draggable = page.locator('slab-draggable');

    const start = await getCenter(
      page.getByRole('button', { name: 'Drag Pour' }),
    );

    await page.mouse.move(start.x, start.y);
    await page.mouse.down();
    await page.mouse.move(start.x + 20, start.y, { steps: 4 });

    expect(await isGrabbed(draggable)).toBe(false);

    await page.mouse.up();

    expect(await page.evaluate(getDragEvents)).toStrictEqual([
      'dragstart Pour',
    ]);
  },
);

test(
  'does not start a drag while it is picked up with the keyboard',
  { tag: '@mouse' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-draggable label="Pour">Pour</slab-draggable>
          <slab-drop-zone label="Done"></slab-drop-zone>`,
    );

    const handle = page.getByRole('button', { name: 'Drag Pour' });

    await handle.focus();
    await page.keyboard.press('Space');
    await page.evaluate(recordDragEvents);

    const start = await getCenter(handle);

    await page.mouse.move(start.x, start.y);
    await page.mouse.down();
    await page.mouse.move(start.x + 20, start.y, { steps: 2 });
    await page.mouse.up();

    expect(await page.evaluate(getDragEvents)).toStrictEqual([]);
    await expect(handle).toHaveAttribute('aria-pressed', 'true');
  },
);
