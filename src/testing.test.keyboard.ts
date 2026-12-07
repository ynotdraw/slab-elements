import { html } from 'lit';
import { expect, test } from './playwright/test.js';
import {
  CalendarTester,
  ComboboxTester,
  ContextMenuTester,
  DatePickerTester,
  DateRangePickerTester,
  DateTimePickerTester,
  ListboxTester,
  MenuTester,
  SelectTester,
  TreeTester,
} from './testing/playwright.js';

test(
  'selectTester selects an Option by label or value with the keyboard',
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-select label="Fruit">
          <slab-option value="apple">Apple</slab-option>
          <slab-option value="banana">Banana</slab-option>
          <slab-option value="cherry">Cherry</slab-option>
        </slab-select>`,
    );

    const select = new SelectTester(page.locator('slab-select'), {
      interaction: 'keyboard',
    });

    await expect(select.root).toDispatchEvents(
      () => select.selectOption('Banana'),
      [{ type: 'input' }, { type: 'change' }],
    );

    await expect(select.trigger).toHaveText('Banana');
    await expect(select.trigger).toHaveAttribute('aria-expanded', 'false');

    await select.selectOption({ value: 'cherry' });
    await expect(select.root).toHaveJSProperty('value', 'cherry');

    await select.selectOption({ index: 0 });
    await expect(select.root).toHaveJSProperty('value', 'apple');

    await expect(select.option('banana')).toHaveText('Banana');
    await expect(select.option({ label: 'Cherry' })).toHaveText('Cherry');
  },
);

test(
  'selectTester selects exactly the Options given when multiple',
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-select label="Fruit" multiple>
          <slab-option value="apple" selected>Apple</slab-option>
          <slab-option value="banana">Banana</slab-option>
          <slab-option value="cherry">Cherry</slab-option>
        </slab-select>`,
    );

    const select = new SelectTester(page.locator('slab-select'), {
      interaction: 'keyboard',
    });

    await select.selectOption(['banana', 'Cherry']);

    await expect(select.root).toHaveJSProperty('selectedOptions.length', 2);
    await expect(select.trigger).toHaveText('Banana, Cherry');
    await expect(select.trigger).toHaveAttribute('aria-expanded', 'false');
  },
);

test(
  'selectTester opens and closes',
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-select label="Fruit">
          <slab-option>Apple</slab-option>
        </slab-select>`,
    );

    const select = new SelectTester(page.locator('slab-select'), {
      interaction: 'keyboard',
    });

    await select.open();
    await select.open();
    await expect(select.listbox).toBeVisible();

    await select.close();
    await select.close();
    await expect(select.listbox).toBeHidden();
  },
);

test(
  'selectTester throws for an Option that does not exist',
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-select label="Fruit">
          <slab-option>Apple</slab-option>
        </slab-select>`,
    );

    const select = new SelectTester(page.locator('slab-select'), {
      interaction: 'keyboard',
    });

    await expect(select.selectOption('Durian')).rejects.toThrow(
      'No Option matches ["Durian"].',
    );
  },
);

test(
  'comboboxTester selects an Option, after searching or not',
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-combobox label="Fruit">
          <slab-option value="apple">Apple</slab-option>
          <slab-option value="banana">Banana</slab-option>
          <slab-option value="blueberry">Blueberry</slab-option>
        </slab-combobox>`,
    );

    const combobox = new ComboboxTester(page.locator('slab-combobox'), {
      interaction: 'keyboard',
    });

    await combobox.selectOption('Banana');
    await expect(combobox.input).toHaveValue('Banana');
    await expect(combobox.root).toHaveJSProperty('value', 'banana');

    await combobox.search('blue');
    await expect(combobox.root.getByRole('option')).toHaveCount(1);

    await combobox.selectOption('Blueberry');
    await expect(combobox.input).toHaveValue('Blueberry');
    await expect(combobox.listbox).toBeHidden();

    await combobox.open();
    await expect(combobox.listbox).toBeVisible();
    await combobox.close();
    await combobox.close();
    await expect(combobox.listbox).toBeHidden();
  },
);

test(
  'comboboxTester selects exactly the Options given and removes tags when multiple',
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-combobox label="Fruit" multiple>
          <slab-option value="apple" selected>Apple</slab-option>
          <slab-option value="banana">Banana</slab-option>
          <slab-option value="cherry">Cherry</slab-option>
        </slab-combobox>`,
    );

    const combobox = new ComboboxTester(page.locator('slab-combobox'), {
      interaction: 'keyboard',
    });

    await combobox.selectOption(['banana', 'cherry']);

    await expect(combobox.root).toHaveJSProperty('values', [
      'banana',
      'cherry',
    ]);

    await expect(combobox.listbox).toBeHidden();

    await combobox.removeTag('Banana');
    await expect(combobox.root).toHaveJSProperty('values', ['cherry']);
    await expect(combobox.tags).toHaveCount(1);
  },
);

test(
  'listboxTester selects Options with the keyboard',
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-listbox label="Fruit" multiple>
          <slab-option value="apple">Apple</slab-option>
          <slab-option value="banana" selected>Banana</slab-option>
          <slab-option value="cherry">Cherry</slab-option>
        </slab-listbox>`,
    );

    const listbox = new ListboxTester(page.locator('slab-listbox'), {
      interaction: 'keyboard',
    });

    await listbox.selectOption(['apple', 'cherry']);

    await expect(listbox.root).toHaveJSProperty('selectedOptions.length', 2);

    await expect(listbox.option('banana')).toHaveAttribute(
      'aria-selected',
      'false',
    );
  },
);

test(
  'menuTester clicks a Menu Item, in a submenu or a Menu Group',
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-menu label="Actions">
          <button slot="anchor">Actions</button>
          <slab-menu-item>Edit</slab-menu-item>
          <slab-menu label="Share">
            <slab-menu-item slot="anchor">Share</slab-menu-item>
            <slab-menu-item>Email</slab-menu-item>
            <slab-menu-item>Link</slab-menu-item>
          </slab-menu>
          <slab-menu-group label="View">
            <slab-menu-item type="checkbox">Grid</slab-menu-item>
          </slab-menu-group>
        </slab-menu>`,
    );

    const menu = new MenuTester(page.locator('slab-menu').first(), {
      interaction: 'keyboard',
    });

    await expect(menu.item('Share', 'Link')).toBeHidden();

    await expect(menu.item('Share', 'Link')).toDispatchEvents(
      () => menu.clickItem('Share', 'Link'),
      [{ type: 'click' }],
    );

    expect(await menu.isOpen()).toBe(false);

    await menu.clickItem('Grid');
    await expect(menu.item('Grid')).toHaveAttribute('aria-checked', 'true');

    await menu.open();
    await expect(menu.items).toHaveCount(3);
    await expect(menu.trigger).toHaveAttribute('aria-expanded', 'true');

    await menu.close();
    expect(await menu.isOpen()).toBe(false);
  },
);

test(
  'contextMenuTester opens with Shift+F10 and clicks a Menu Item',
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-context-menu label="File">
          <button slot="target">Target</button>
          <slab-menu-item>Rename</slab-menu-item>
          <slab-menu-item>Delete</slab-menu-item>
        </slab-context-menu>`,
    );

    const menu = new ContextMenuTester(page.locator('slab-context-menu'), {
      interaction: 'keyboard',
    });

    await menu.open();
    await menu.open();
    await expect(menu.item('Rename')).toBeVisible();

    await expect(menu.item('Delete')).toDispatchEvents(
      () => menu.clickItem('Delete'),
      [{ type: 'click' }],
    );

    await expect(menu.target).toHaveText('Target');
  },
);

test(
  'calendarTester selects a day in another month with the keys',
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await render(
      () => html`<slab-calendar value="2026-10-12"></slab-calendar>`,
    );

    const calendar = new CalendarTester(page.locator('slab-calendar'), {
      interaction: 'keyboard',
    });

    await calendar.selectDate('2027-02-03');
    await expect(calendar.root).toHaveJSProperty('value', '2027-02-03');
    await expect(calendar.heading).toHaveText('February 2027');

    await calendar.selectDate('2026-09-30');
    await expect(calendar.root).toHaveJSProperty('value', '2026-09-30');

    await expect(calendar.previousButton).toBeVisible();
    await expect(calendar.nextButton).toBeVisible();
  },
);

test(
  'calendarTester selects a range',
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await render(
      () => html`<slab-calendar range value=""></slab-calendar>`,
      undefined,
    );

    const calendar = new CalendarTester(page.locator('slab-calendar'), {
      interaction: 'keyboard',
    });

    await calendar.goTo('2026-10-01');
    await calendar.selectRange('2026-10-12', '2026-11-03');

    await expect(calendar.root).toHaveJSProperty(
      'value',
      '2026-10-12/2026-11-03',
    );
  },
);

test(
  'calendarTester throws for a day after max',
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-calendar
          max="2026-10-31"
          value="2026-10-12"
        ></slab-calendar>`,
    );

    const calendar = new CalendarTester(page.locator('slab-calendar'), {
      interaction: 'keyboard',
    });

    await expect(calendar.goTo('2026-12-01')).rejects.toThrow(
      'Could not move to 2026-12-01 with the keyboard.',
    );
  },
);

test(
  'datePickerTester picks a day',
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-date-picker
          label="Due"
          value="2026-10-01"
        ></slab-date-picker>`,
    );

    const picker = new DatePickerTester(page.locator('slab-date-picker'), {
      interaction: 'keyboard',
    });

    await expect(picker.root).toDispatchEvents(
      () => picker.selectDate('2026-11-15'),
      [{ type: 'input' }, { type: 'change' }],
    );

    await expect(picker.input).toHaveValue('2026-11-15');
    await expect(picker.popover).toBeHidden();

    await picker.open();
    await expect(picker.popover).toBeVisible();
    await expect(picker.button).toHaveAttribute('aria-expanded', 'true');

    await picker.close();
    await picker.close();
    await expect(picker.popover).toBeHidden();
  },
);

test(
  'dateRangePickerTester picks a range',
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-date-range-picker
          label="Stay"
          start-value="2026-10-01"
        ></slab-date-range-picker>`,
    );

    const picker = new DateRangePickerTester(
      page.locator('slab-date-range-picker'),
      {
        interaction: 'keyboard',
      },
    );

    await picker.selectRange('2026-10-12', '2026-10-16');

    await expect(picker.startInput).toHaveValue('2026-10-12');
    await expect(picker.endInput).toHaveValue('2026-10-16');
    await expect(picker.popover).toBeHidden();
  },
);

test(
  'dateTimePickerTester picks a day and a time',
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-date-time-picker
          label="Starts"
          value="2026-10-01T08:00"
        ></slab-date-time-picker>`,
    );

    const picker = new DateTimePickerTester(
      page.locator('slab-date-time-picker'),
      {
        interaction: 'keyboard',
      },
    );

    await picker.selectDateTime('2026-10-12T09:30');

    await expect(picker.input).toHaveValue('2026-10-12T09:30');
    await expect(picker.root).toHaveJSProperty('value', '2026-10-12T09:30');
    await expect(picker.popover).toBeHidden();
  },
);

test(
  'treeTester expands, collapses and selects nested Tree Items',
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-tree label="Files" multiple>
          <slab-tree-item>
            Documents
            <slab-tree-item>
              Taxes
              <slab-tree-item>2026</slab-tree-item>
            </slab-tree-item>
          </slab-tree-item>
          <slab-tree-item>Photos</slab-tree-item>
        </slab-tree>`,
    );

    const tree = new TreeTester(page.locator('slab-tree'), {
      interaction: 'keyboard',
    });

    await expect(tree.item('Documents', 'Taxes', '2026')).toBeHidden();

    await tree.select('Documents', 'Taxes', '2026');

    await expect(tree.item('Documents', 'Taxes', '2026')).toHaveAttribute(
      'aria-selected',
      'true',
    );

    await tree.deselect('Documents', 'Taxes', '2026');

    await expect(tree.item('Documents', 'Taxes', '2026')).toHaveAttribute(
      'aria-selected',
      'false',
    );

    await tree.collapse('Documents');

    await expect(tree.item('Documents')).toHaveAttribute(
      'aria-expanded',
      'false',
    );

    // Already collapsed, and one with no children, leave it be.
    await tree.collapse('Documents');
    await tree.expand('Photos');

    await expect(tree.item('Photos')).not.toHaveAttribute('aria-expanded');
    await expect(tree.tree).toBeVisible();
  },
);
