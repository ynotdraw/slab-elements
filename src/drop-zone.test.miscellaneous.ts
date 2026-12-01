import { html } from 'lit';
import { expect, test } from './playwright/test.js';

// A native drag from outside Slab, such as a link from another window, can't
// be made by Playwright, so its events are dispatched with a `DataTransfer`
// built in the page. `types` null dispatches one with no `DataTransfer` at all.
//
// Runs in the page, passed to `evaluate()`.
function dispatchDragEvent(
  element: HTMLElement,
  {
    type,
    types = ['text/uri-list'],
  }: { type: string; types?: string[] | null },
) {
  let dataTransfer: DataTransfer | null = null;

  if (types) {
    dataTransfer = new DataTransfer();

    for (const type of types) {
      dataTransfer.setData(type, 'https://example.com');
    }
  }

  const event = new DragEvent(type, {
    bubbles: true,
    cancelable: true,
    composed: true,
    dataTransfer,
  });

  element.dispatchEvent(event);

  return event.defaultPrevented;
}

function isOver(element: HTMLElement) {
  return element.matches(':state(over)');
}

test('defines itself', { tag: '@miscellaneous' }, async ({ render, page }) => {
  await render(() => html`<slab-drop-zone label="Label"></slab-drop-zone>`);

  await expect(page.locator('slab-drop-zone')).toBeInTheCustomElementRegistry(
    'slab-drop-zone',
  );
});

test(
  'throws when `label` is undefined',
  { tag: '@miscellaneous' },
  async ({ render }) => {
    await expect(
      render(() => html`<slab-drop-zone></slab-drop-zone>`),
    ).rejects.toThrow();
  },
);

test(
  'takes a native drag it accepts',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-drop-zone label="Label" accept="text/uri-list">
          <span>Inside</span>
        </slab-drop-zone>`,
    );

    const host = page.locator('slab-drop-zone');
    const inside = page.locator('span');

    expect(await host.evaluate(dispatchDragEvent, { type: 'dragenter' })).toBe(
      true,
    );

    expect(await host.evaluate(isOver)).toBe(true);

    expect(
      await inside.evaluate(dispatchDragEvent, { type: 'dragenter' }),
    ).toBe(true);

    expect(await inside.evaluate(dispatchDragEvent, { type: 'dragover' })).toBe(
      true,
    );

    // Leaving what's inside it isn't leaving it.
    await inside.evaluate(dispatchDragEvent, { type: 'dragleave' });
    expect(await host.evaluate(isOver)).toBe(true);

    await host.evaluate(dispatchDragEvent, { type: 'dragleave' });
    expect(await host.evaluate(isOver)).toBe(false);

    // More leaves than enters, as when a drag starts inside it.
    await host.evaluate(dispatchDragEvent, { type: 'dragleave' });
    expect(await host.evaluate(isOver)).toBe(false);

    await host.evaluate(dispatchDragEvent, { type: 'dragenter' });
    await inside.evaluate(dispatchDragEvent, { type: 'dragenter' });

    // Canceled, so the browser doesn't also open the link.
    await expect(host).toDispatchEvents(
      () => inside.evaluate(dispatchDragEvent, { type: 'drop' }),
      [
        {
          type: 'drop',
          bubbles: true,
          cancelable: true,
          composed: true,
          defaultPrevented: true,
          target: '',
        },
      ],
    );

    expect(await host.evaluate(isOver)).toBe(false);
  },
);

test(
  'does not take a native drag it does not accept, or while it is disabled',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-drop-zone label="Tasks" accept="application/x-task">
          </slab-drop-zone>
          <slab-drop-zone label="Disabled" disabled></slab-drop-zone>`,
    );

    for (const host of await page.locator('slab-drop-zone').all()) {
      expect(
        await host.evaluate(dispatchDragEvent, { type: 'dragenter' }),
      ).toBe(false);

      expect(await host.evaluate(dispatchDragEvent, { type: 'dragover' })).toBe(
        false,
      );

      expect(await host.evaluate(isOver)).toBe(false);
    }

    expect(
      await page
        .locator('slab-drop-zone')
        .first()
        .evaluate(dispatchDragEvent, { type: 'dragover', types: null }),
    ).toBe(false);
  },
);

test(
  'sets a native drag’s `dropEffect` to its `drop-effect`',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-drop-zone
          label="Label"
          drop-effect="copy"
        ></slab-drop-zone>`,
    );

    // A `DataTransfer` made with `new` ignores `dropEffect`, so the event's
    // stands in.
    expect(
      await page.locator('slab-drop-zone').evaluate((element) => {
        let dropEffect = '';

        const dataTransfer = new DataTransfer();

        Object.defineProperty(dataTransfer, 'dropEffect', {
          set(value: string) {
            dropEffect = value;
          },
        });

        element.dispatchEvent(
          new DragEvent('dragover', {
            bubbles: true,
            cancelable: true,
            dataTransfer,
          }),
        );

        return dropEffect;
      }),
    ).toBe('copy');
  },
);

test(
  'is no longer over or droppable once removed',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-draggable label="Pour">Pour</slab-draggable>
          <slab-drop-zone label="Done"></slab-drop-zone>`,
    );

    await page.getByRole('button', { name: 'Drag Pour' }).focus();
    await page.keyboard.press('Space');

    expect(
      await page.locator('slab-drop-zone').evaluate((element) => {
        element.remove();

        return (
          element.matches(':state(over)') ||
          element.matches(':state(droppable)')
        );
      }),
    ).toBe(false);

    // Dropped on nothing, since it's gone.
    await page.keyboard.press('Escape');
  },
);
