import { html } from 'lit';
import { expect, test } from './playwright/test.js';

test(
  'selects options on click',
  { tag: '@mouse' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-listbox label="Label">
          <slab-option value="one">One</slab-option>
          <slab-option value="two"><span>Two</span></slab-option>
        </slab-listbox>`,
    );

    const host = page.locator('slab-listbox');
    const options = page.locator('slab-option');

    await expect(host).toDispatchEvents(
      () => options.nth(0).click(),
      [
        { type: 'input', bubbles: true, cancelable: false, composed: true },
        { type: 'change', bubbles: true, cancelable: false, composed: true },
      ],
    );

    await expect(host).toHaveJSProperty('value', 'one');
    await expect(host).toHaveJSProperty('activeOption.value', 'one');

    // Focus goes to the listbox, since options aren't focusable.
    await expect(page.getByRole('listbox')).toBeFocused();

    // On an element inside the option.
    await page.locator('slab-option span').click();

    await expect(host).toHaveJSProperty('value', 'two');
    await expect(options.nth(0)).toHaveJSProperty('selected', false);
    await expect(options.nth(1)).toHaveJSProperty('selected', true);
  },
);

test(
  'toggles options on click when multiple',
  { tag: '@mouse' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-listbox label="Label" multiple>
          <slab-option value="one">One</slab-option>
          <slab-option value="two">Two</slab-option>
        </slab-listbox>`,
    );

    const host = page.locator('slab-listbox');
    const options = page.locator('slab-option');

    await options.nth(1).click();
    await options.nth(0).click();

    await expect(host).toHaveJSProperty('values', ['one', 'two']);

    await options.nth(1).click();

    await expect(host).toHaveJSProperty('values', ['one']);
  },
);

test(
  'does not select disabled options on click',
  { tag: '@mouse' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-listbox label="Label">
          <slab-option value="one" disabled>One</slab-option>
        </slab-listbox>`,
    );

    const host = page.locator('slab-listbox');

    await expect(host).not.toDispatchEvents(
      // Forced because it's disabled, which Playwright won't click otherwise.
      () => page.locator('slab-option').click({ force: true }),
      [{ type: 'input' }, { type: 'change' }],
    );

    await expect(host).toHaveJSProperty('value', '');
    await expect(host).toHaveJSProperty('activeOption', null);
  },
);

test(
  'does not select options on click when disabled',
  { tag: '@mouse' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-listbox label="Label" disabled>
          <slab-option value="one">One</slab-option>
        </slab-listbox>`,
    );

    const host = page.locator('slab-listbox');

    // Forced because it's disabled, which Playwright won't click otherwise.
    await page.locator('slab-option').click({ force: true });

    await expect(host).toHaveJSProperty('value', '');
    await expect(page.getByRole('listbox')).not.toBeFocused();
  },
);

test(
  'does nothing on a click that misses its options',
  { tag: '@mouse' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<style>
            slab-listbox::part(listbox) {
              padding-block-end: 2rem;
            }
          </style>

          <slab-listbox label="Label">
            <slab-option value="one">One</slab-option>
          </slab-listbox>`,
    );

    const host = page.locator('slab-listbox');

    await page.getByRole('listbox').click({ position: { x: 5, y: 30 } });

    await expect(host).toHaveJSProperty('value', '');
  },
);

// A Combobox keeps focus in its input while the user clicks an option, by
// preventing the default of "mousedown".
test(
  'leaves focus alone when "mousedown" is canceled',
  { tag: '@mouse' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<input aria-label="Label" />

          <slab-listbox
            label="Label"
            @mousedown=${(event: MouseEvent) => event.preventDefault()}
          >
            <slab-option value="one">One</slab-option>
          </slab-listbox>`,
    );

    const host = page.locator('slab-listbox');

    await page.getByRole('textbox').focus();
    await page.locator('slab-option').click();

    await expect(page.getByRole('textbox')).toBeFocused();
    await expect(host).toHaveJSProperty('value', 'one');
  },
);

test(
  'is focused by a click on its label, unless it is disabled',
  { tag: '@mouse' },
  async ({ render, page, setProperty }) => {
    await render(
      () =>
        html`<slab-listbox label="Label">
          <slab-option>One</slab-option>
        </slab-listbox>`,
    );

    const host = page.locator('slab-listbox');
    const listbox = page.getByRole('listbox');

    await page.getByText('Label').click();
    await expect(listbox).toBeFocused();

    await listbox.blur();
    await setProperty(host, 'disabled', true);
    await page.getByText('Label').click();

    await expect(listbox).not.toBeFocused();
  },
);

test(
  'is focused when an outside label is clicked',
  { tag: '@mouse' },
  async ({ render, page }) => {
    await render(
      () => html`
        <label for="control">For</label>

        <label>
          <span>Around</span>
          <slab-listbox id="control" label="Label">
            <slab-option>One</slab-option>
          </slab-listbox>
        </label>

        <button type="button">Elsewhere</button>
      `,
    );

    const focusable = page.locator('slab-listbox');

    await page.getByText('For', { exact: true }).click();
    await expect(focusable).toBeFocused();

    await page.getByRole('button', { name: 'Elsewhere' }).focus();
    await expect(focusable).not.toBeFocused();

    await page.getByText('Around', { exact: true }).click();
    await expect(focusable).toBeFocused();
  },
);

const getOrder = (page: import('@playwright/test').Page) => {
  return page.locator('slab-listbox').evaluate((element) => {
    return [...element.querySelectorAll('slab-option')]
      .map((option) => option.textContent.trim())
      .join(', ');
  });
};

// A point on an Option, `fraction` of the way down it.
const getPoint = (
  page: import('@playwright/test').Page,
  name: string,
  fraction: number,
) => {
  return page
    .getByRole('option', { name, exact: true })
    .evaluate((option, fraction) => {
      const { height, left, top, width } = option.getBoundingClientRect();
      return { x: left + width / 2, y: top + height * fraction };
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
  'moves an option before or after another when it is dragged there when `reorderable`, without selecting it',
  { tag: '@mouse' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-listbox label="Label" reorderable>
          <slab-option>One</slab-option>
          <slab-option>Two</slab-option>
          <slab-option disabled>Three</slab-option>
        </slab-listbox>`,
    );

    const host = page.locator('slab-listbox');
    const one = page.getByRole('option', { name: 'One' });
    const two = page.getByRole('option', { name: 'Two' });

    await drag(
      page,
      await getPoint(page, 'One', 0.5),
      await getPoint(page, 'Two', 0.8),
    );

    expect(await hasState(one, 'grabbed')).toBe(true);
    expect(await hasState(two, 'drop-after')).toBe(true);
    await expect(page.getByRole('listbox')).toBeFocused();

    await expect(one).toDispatchEvents(
      () => page.mouse.up(),
      [{ type: 'move', bubbles: true, cancelable: false, composed: true }],
    );

    expect(await getOrder(page)).toBe('Two, One, Three');
    await expect(host).toHaveJSProperty('value', '');

    // Next to a disabled one, but not by one.
    await drag(
      page,
      await getPoint(page, 'Three', 0.5),
      await getPoint(page, 'Two', 0.2),
    );

    await expect(host).not.toDispatchEvents(
      () => page.mouse.up(),
      [{ type: 'move' }],
    );

    await drag(
      page,
      await getPoint(page, 'One', 0.5),
      await getPoint(page, 'Three', 0.8),
    );

    await page.mouse.up();
    expect(await getOrder(page)).toBe('Two, Three, One');

    // A press that doesn't move still selects.
    await one.click();
    await expect(host).toHaveJSProperty('value', 'One');
  },
);
