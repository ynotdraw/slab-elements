import { html } from 'lit';
import { expect, test } from './playwright/test.js';

test(
  'selects a row when it is clicked when `single`, but not when a control in it is',
  { tag: '@mouse' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-grid-list label="Label" selectable>
          <slab-grid-list-item label="One">
            <span>One</span>
            <button type="button"><span>Edit</span></button>
          </slab-grid-list-item>
          <slab-grid-list-item>Two</slab-grid-list-item>
          <slab-grid-list-item disabled>Three</slab-grid-list-item>
        </slab-grid-list>`,
    );

    const host = page.locator('slab-grid-list');
    const one = page.getByRole('row', { name: 'One' });
    const two = page.getByRole('row', { name: 'Two' });
    const three = page.getByRole('row', { name: 'Three' });

    await expect(host).toDispatchEvents(
      () => page.getByText('One', { exact: true }).click(),
      [{ type: 'change', bubbles: true, cancelable: false, composed: true }],
    );

    await expect(one).toHaveJSProperty('selected', true);
    await expect(one).toBeFocused();

    // Already selected.
    await expect(host).not.toDispatchEvents(
      () => one.click({ position: { x: 1, y: 1 } }),
      [{ type: 'change' }],
    );

    await two.click();

    await expect(two).toHaveJSProperty('selected', true);
    await expect(one).toHaveJSProperty('selected', false);

    await expect(host).not.toDispatchEvents(
      () => page.getByText('Edit').click(),
      [{ type: 'change' }],
    );

    await expect(page.getByRole('button', { name: 'Edit' })).toBeFocused();
    await expect(one).toHaveAttribute('tabindex', '0');

    await expect(host).not.toDispatchEvents(
      () => three.click({ force: true }),
      [{ type: 'change' }],
    );

    await expect(three).toHaveJSProperty('selected', false);
  },
);

test(
  'toggles a row when it is clicked when `multiple`',
  { tag: '@mouse' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-grid-list label="Label" multiple>
          <slab-grid-list-item>One</slab-grid-list-item>
          <slab-grid-list-item>Two</slab-grid-list-item>
        </slab-grid-list>`,
    );

    const one = page.getByRole('row', { name: 'One' });
    const two = page.getByRole('row', { name: 'Two' });

    await one.click();
    await two.click();

    await expect(one).toHaveJSProperty('selected', true);
    await expect(two).toHaveJSProperty('selected', true);

    await one.click();
    await expect(one).toHaveJSProperty('selected', false);
  },
);

test(
  'selects nothing when a row is clicked when rows can not be selected',
  { tag: '@mouse' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-grid-list label="Label">
          <slab-grid-list-item>One</slab-grid-list-item>
        </slab-grid-list>`,
    );

    const one = page.getByRole('row', { name: 'One' });

    await expect(page.locator('slab-grid-list')).not.toDispatchEvents(
      () => one.click(),
      [{ type: 'change' }],
    );

    await expect(one).toHaveJSProperty('selected', false);
    await expect(one).toBeFocused();
  },
);

test(
  'can not focus a disabled row by clicking it',
  { tag: '@mouse' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-grid-list label="Label">
          <slab-grid-list-item>One</slab-grid-list-item>
          <slab-grid-list-item disabled>Two</slab-grid-list-item>
        </slab-grid-list>`,
    );

    await page.getByRole('row', { name: 'Two' }).click({ force: true });
    await expect(page.getByRole('row', { name: 'Two' })).not.toBeFocused();
  },
);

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

const getOrder = (page: import('@playwright/test').Page) => {
  return page.locator('slab-grid-list').evaluate((element) => {
    return [...element.children]
      .map((child) => child.textContent.trim())
      .join(', ');
  });
};

// A point on a row, `fraction` of the way down it, near its start.
const getPoint = (
  page: import('@playwright/test').Page,
  name: string,
  fraction: number,
) => {
  return page
    .getByRole('row', { name, exact: true })
    .evaluate((row, fraction) => {
      const { height, left, top } = row.getBoundingClientRect();
      return { x: left + 5, y: top + height * fraction };
    }, fraction);
};

const drag = async (
  page: import('@playwright/test').Page,
  from: { x: number; y: number },
  to: { x: number; y: number },
) => {
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(to.x, to.y, { steps: 5 });
};

const hasState = (locator: import('@playwright/test').Locator, state: string) =>
  locator.evaluate(
    (element, state) => element.matches(`:state(${state})`),
    state,
  );

test(
  'moves a row before or after another when it is dragged there when `reorderable`',
  { tag: '@mouse' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-grid-list label="Label" reorderable selectable>
          <slab-grid-list-item>One</slab-grid-list-item>
          <slab-grid-list-item>Two</slab-grid-list-item>
          <slab-grid-list-item>Three</slab-grid-list-item>
        </slab-grid-list>`,
    );

    await page.evaluate(recordAnnouncements);

    const one = page.getByRole('row', { name: 'One' });
    const three = page.getByRole('row', { name: 'Three' });

    // After Three, from its bottom half.
    await drag(
      page,
      await getPoint(page, 'One', 0.5),
      await getPoint(page, 'Three', 0.8),
    );

    expect(await hasState(one, 'grabbed')).toBe(true);
    expect(await hasState(three, 'drop-after')).toBe(true);
    await expect(one).toBeFocused();

    await expect(one).toDispatchEvents(
      () => page.mouse.up(),
      [{ type: 'move', bubbles: true, cancelable: false, composed: true }],
    );

    expect(await getOrder(page)).toBe('Two, Three, One');
    expect(await hasState(one, 'grabbed')).toBe(false);
    expect(await hasState(three, 'drop-after')).toBe(false);

    // Before Two, from its top half.
    await drag(
      page,
      await getPoint(page, 'One', 0.5),
      await getPoint(page, 'Two', 0.2),
    );

    expect(
      await hasState(page.getByRole('row', { name: 'Two' }), 'drop-before'),
    ).toBe(true);

    await page.mouse.up();
    expect(await getOrder(page)).toBe('One, Two, Three');

    // Below every row is after the last.
    const last = await getPoint(page, 'Three', 1);

    await drag(page, await getPoint(page, 'One', 0.5), {
      x: last.x,
      y: last.y + 50,
    });

    await page.mouse.up();
    expect(await getOrder(page)).toBe('Two, Three, One');

    await expect
      .poll(() => page.evaluate(getAnnouncements))
      .toStrictEqual([
        'One moved to position 3 of 3',
        'One moved to position 1 of 3',
        'One moved to position 3 of 3',
      ]);

    // A drag isn't a click, so nothing was selected along the way.
    await expect(page.locator('slab-grid-list')).toHaveJSProperty(
      'selectedItem',
      null,
    );

    // A press that doesn't move is still a click.
    await one.click();
    await expect(one).toHaveAttribute('aria-selected', 'true');
  },
);

test(
  'does not move a row dropped where it was, or when Escape is pressed, when `reorderable`',
  { tag: '@mouse' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-grid-list label="Label" reorderable>
          <slab-grid-list-item>One</slab-grid-list-item>
          <slab-grid-list-item>Two</slab-grid-list-item>
        </slab-grid-list>`,
    );

    const host = page.locator('slab-grid-list');
    const one = page.getByRole('row', { name: 'One' });

    // Just past the threshold, still on itself.
    const point = await getPoint(page, 'One', 0.3);
    await drag(page, point, { x: point.x, y: point.y + 6 });
    expect(await hasState(one, 'grabbed')).toBe(true);

    await expect(host).not.toDispatchEvents(
      () => page.mouse.up(),
      [{ type: 'move' }],
    );

    // Before Two is where it already is.
    await drag(page, point, await getPoint(page, 'Two', 0.2));

    await expect(host).not.toDispatchEvents(
      () => page.mouse.up(),
      [{ type: 'move' }],
    );

    // Put back.
    await drag(page, point, await getPoint(page, 'Two', 0.8));
    await page.keyboard.press('Escape');
    expect(await hasState(one, 'grabbed')).toBe(false);

    await expect(host).not.toDispatchEvents(
      () => page.mouse.up(),
      [{ type: 'move' }],
    );

    expect(await getOrder(page)).toBe('One, Two');
  },
);

test(
  'does not drag a disabled row, by a control, with the right button, or when not `reorderable`',
  { tag: '@mouse' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-grid-list label="Label">
          <slab-grid-list-item label="One">
            One <button type="button">Edit</button>
          </slab-grid-list-item>
          <slab-grid-list-item disabled>Two</slab-grid-list-item>
          <slab-grid-list-item>Three</slab-grid-list-item>
        </slab-grid-list>`,
    );

    const host = page.locator('slab-grid-list');
    const below = await getPoint(page, 'Three', 0.8);

    await drag(page, await getPoint(page, 'One', 0.5), below);

    await expect(host).not.toDispatchEvents(
      () => page.mouse.up(),
      [{ type: 'move' }],
    );

    await host.evaluate((element: HTMLElement & { reorderable: boolean }) => {
      element.reorderable = true;
    });

    await drag(page, await getPoint(page, 'Two', 0.5), below);

    await expect(host).not.toDispatchEvents(
      () => page.mouse.up(),
      [{ type: 'move' }],
    );

    const edit = await page
      .getByRole('button', { name: 'Edit' })
      .evaluate((button) => {
        const { height, left, top, width } = button.getBoundingClientRect();
        return { x: left + width / 2, y: top + height / 2 };
      });

    await drag(page, edit, below);

    await expect(host).not.toDispatchEvents(
      () => page.mouse.up(),
      [{ type: 'move' }],
    );

    const one = await getPoint(page, 'One', 0.5);
    await page.mouse.move(one.x, one.y);
    await page.mouse.down({ button: 'right' });
    await page.mouse.move(below.x, below.y, { steps: 5 });

    await expect(host).not.toDispatchEvents(
      () => page.mouse.up({ button: 'right' }),
      [{ type: 'move' }],
    );

    expect(await getOrder(page)).toBe('One Edit, Two, Three');
  },
);

// Touch can't be emulated on a desktop project, so a finger's pointer events
// are dispatched instead, on the element at a point, with the id of the
// mouse's pointer, which every browser has and so lets be captured.
const getPointerId = async (page: import('@playwright/test').Page) => {
  const id = page.evaluate(() => {
    return new Promise<number>((resolve) => {
      addEventListener(
        'pointermove',
        (event) => {
          resolve(event.pointerId);
        },
        { once: true },
      );
    });
  });

  await page.mouse.move(1, 1);
  await page.mouse.move(2, 2);

  return id;
};

const touch = (
  page: import('@playwright/test').Page,
  type: string,
  point: { x: number; y: number },
  pointerId: number,
) => {
  return page.evaluate(
    ({ point, pointerId, type }) => {
      const target = document.elementFromPoint(point.x, point.y);

      // Whether it was canceled.
      return !target?.dispatchEvent(
        new PointerEvent(type, {
          bubbles: true,
          cancelable: true,
          clientX: point.x,
          clientY: point.y,
          composed: true,
          isPrimary: true,
          pointerId,
          pointerType: 'touch',
        }),
      );
    },
    { point, pointerId, type },
  );
};

// A plain event stands in for a touch's own, since not every browser here
// has `TouchEvent`. Returns whether it was canceled.
const dispatchCancelable = (
  locator: import('@playwright/test').Locator,
  type: string,
) => {
  return locator.evaluate((element, type) => {
    return !element.dispatchEvent(
      new Event(type, { bubbles: true, cancelable: true, composed: true }),
    );
  }, type);
};

test(
  'drags a row by touch once it is held when `reorderable`',
  { tag: '@mouse' },
  async ({ render, page }) => {
    await page.clock.install();

    await render(
      () =>
        html`<slab-grid-list label="Label" reorderable>
          <slab-grid-list-item>One</slab-grid-list-item>
          <slab-grid-list-item>Two</slab-grid-list-item>
          <slab-grid-list-item>Three</slab-grid-list-item>
        </slab-grid-list>`,
    );

    const pointerId = await getPointerId(page);
    const host = page.locator('slab-grid-list');
    const one = page.getByRole('row', { name: 'One' });
    const from = await getPoint(page, 'One', 0.5);

    // Not canceled, so a swipe can still scroll.
    expect(await touch(page, 'pointerdown', from, pointerId)).toBe(false);

    // Held, its text isn't selected and the browser's menu doesn't open.
    expect(await dispatchCancelable(one, 'selectstart')).toBe(true);
    expect(await dispatchCancelable(one, 'contextmenu')).toBe(true);
    expect(await dispatchCancelable(host, 'touchmove')).toBe(false);

    await page.clock.runFor(500);

    expect(await hasState(one, 'grabbed')).toBe(true);
    await expect(one).toBeFocused();

    // Now the page doesn't scroll.
    expect(await dispatchCancelable(host, 'touchmove')).toBe(true);

    await touch(
      page,
      'pointermove',
      await getPoint(page, 'Three', 0.8),
      pointerId,
    );

    expect(
      await hasState(page.getByRole('row', { name: 'Three' }), 'drop-after'),
    ).toBe(true);

    await expect(one).toDispatchEvents(
      () => dispatchCancelable(host, 'lostpointercapture'),
      [{ type: 'move', bubbles: true, cancelable: false, composed: true }],
    );

    expect(await getOrder(page)).toBe('Two, Three, One');

    // Once it's dropped, its text can be selected again.
    expect(await dispatchCancelable(one, 'selectstart')).toBe(false);
  },
);

test(
  'does not drag a row by a touch that moves, lifts or is taken over before it is held when `reorderable`',
  { tag: '@mouse' },
  async ({ render, page }) => {
    await page.clock.install();

    await render(
      () =>
        html`<slab-grid-list label="Label" reorderable>
          <slab-grid-list-item>One</slab-grid-list-item>
          <slab-grid-list-item>Two</slab-grid-list-item>
        </slab-grid-list>`,
    );

    const pointerId = await getPointerId(page);
    const host = page.locator('slab-grid-list');
    const one = page.getByRole('row', { name: 'One' });
    const from = await getPoint(page, 'One', 0.5);

    // A swipe. A little wobble isn't one.
    await touch(page, 'pointerdown', from, pointerId);
    await touch(page, 'pointermove', { x: from.x, y: from.y + 3 }, pointerId);
    await touch(page, 'pointermove', { x: from.x, y: from.y + 20 }, pointerId);
    await page.clock.runFor(500);
    expect(await hasState(one, 'grabbed')).toBe(false);
    expect(await dispatchCancelable(host, 'touchmove')).toBe(false);

    // A tap.
    await touch(page, 'pointerdown', from, pointerId);
    await touch(page, 'pointerup', from, pointerId);
    await page.clock.runFor(500);
    expect(await hasState(one, 'grabbed')).toBe(false);

    // Taken over by the browser once it's dragging, which puts it back.
    await touch(page, 'pointerdown', from, pointerId);
    await page.clock.runFor(500);

    await touch(
      page,
      'pointermove',
      await getPoint(page, 'Two', 0.8),
      pointerId,
    );

    await expect(host).not.toDispatchEvents(async () => {
      await touch(page, 'pointercancel', from, pointerId);
      await dispatchCancelable(host, 'lostpointercapture');
    }, [{ type: 'move' }]);

    expect(await hasState(one, 'grabbed')).toBe(false);
    expect(await getOrder(page)).toBe('One, Two');
  },
);
