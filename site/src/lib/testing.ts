// Testing what's built with Slab, with the Playwright page objects that ship
// in the package at `slab-elements/testing/playwright.js`. In the same shape
// as Get started, so the page and its Markdown twin share one renderer.
import { type Section } from './get-started.ts';

export const title = 'Test with Playwright';

export const summary =
  'Pick an Option, a Menu Item or a day in your tests in one line, the way a user would, with the testers that ship with Slab.';

export const sections: Section[] = [
  {
    id: 'why',
    heading: 'Why testers',
    text: "Most of Slab needs nothing special to test. Playwright's `getByRole()` reaches through shadow roots, so you click a Switch or check a Checkbox as you would a native one. But a few elements take several steps to drive. Picking from a Select means opening it, finding the Option and clicking it, or with the keyboard, moving to it while focus stays put. A day in a Calendar may be months away. Testers do those steps for you, the way a user would. They ship with Slab, so they change when Slab does.",
  },
  {
    id: 'import',
    heading: 'Import a tester',
    text: "They're in the package already, at `slab-elements/testing/playwright.js`, so there's nothing else to install but Playwright. Make one with a locator for the element, then call what a user would do.",
    code: {
      code: `import { expect, test } from '@playwright/test';
import { SelectTester } from 'slab-elements/testing/playwright.js';

test('picks a fruit', async ({ page }) => {
  await page.goto('/order');

  const fruit = new SelectTester(page.locator('slab-select[label="Fruit"]'));

  await fruit.selectOption('Banana');
  await expect(fruit.trigger).toHaveText('Banana');
});`,
      label: 'order.test.ts',
      lang: 'ts',
    },
    coda: "They won't end up in your app. Nothing in Slab imports them, they're left out of the package's `sideEffects`, and they import only Playwright's types, so they add no code even to your tests. Each action waits as Playwright's own do, so there's nothing to wait for after one.",
  },
  {
    id: 'keyboard',
    heading: 'With the keyboard',
    text: 'Testers click by default. Pass `interaction: "keyboard"` and they use only the keys a user would instead, like the arrows to move, Enter to choose and Escape to close. Run a test both ways to know both work.',
    code: {
      code: `for (const interaction of ['mouse', 'keyboard'] as const) {
  test(\`picks a fruit with the \${interaction}\`, async ({ page }) => {
    await page.goto('/order');

    const fruit = new SelectTester(page.locator('slab-select'), {
      interaction,
    });

    await fruit.selectOption('Banana');
    await expect(page.locator('slab-select')).toHaveJSProperty(
      'value',
      'banana',
    );
  });
}`,
      label: 'order.test.ts',
      lang: 'ts',
    },
  },
  {
    id: 'testers',
    heading: 'The testers',
    text: 'Each one has a `root`, the locator you gave it, and locators for its parts to assert on, such as `trigger`, `listbox` and `options`.',
    points: [
      {
        title: 'SelectTester',
        text: "`selectOption()` takes what Playwright's does for a `<select>`: a value, a label, `{ index }`, or a list of them with `multiple`. Also `open()`, `close()` and `option()`.",
      },
      {
        title: 'ComboboxTester',
        text: '`selectOption()` as for Select, `search()` to type and filter, `removeTag()` with `multiple`, and `open()` and `close()`.',
      },
      {
        title: 'ListboxTester',
        text: '`selectOption()`, as for Select.',
      },
      {
        title: 'MenuTester and ContextMenuTester',
        text: "`clickItem('Share', 'Email')` opens the menu and each submenu on the way. Also `item()`, `open()`, `close()` and `isOpen()`.",
      },
      {
        title: 'CalendarTester',
        text: '`selectDate()` and `selectRange()` with "yyyy-mm-dd" days, moving to the month first, and `goTo()` and `day()`.',
      },
      {
        title: 'DatePickerTester and friends',
        text: "Date Picker's `selectDate()`, Date Range Picker's `selectRange()` and Date Time Picker's `selectDateTime()` open the popover and pick. Each has a `calendar`, a CalendarTester.",
      },
      {
        title: 'TreeTester',
        text: "`select()`, `deselect()`, `expand()` and `collapse()` take a path, as `select('Documents', 'Taxes')`, and expand what's on the way.",
      },
    ],
  },
  {
    id: 'menus-and-dates',
    heading: 'Menus and dates',
    text: 'A Menu Item in a submenu is named by its path, from the top. A day is a "yyyy-mm-dd" string, as Calendar\'s value is, however the page\'s language writes it.',
    code: {
      code: `const menu = new MenuTester(page.locator('slab-menu[label="Actions"]'));

await menu.clickItem('Share', 'Email');

const due = new DatePickerTester(page.locator('slab-date-picker'));

await due.selectDate('2026-10-12');
await expect(due.input).toHaveValue('2026-10-12');`,
      label: 'actions.test.ts',
      lang: 'ts',
    },
  },
  {
    id: 'no-tester',
    heading: 'Everything else',
    text: "The rest of Slab is one step from Playwright, so there's no tester for it. Find an element by its role and name, as you would a native one, and act on it.",
    code: {
      code: `await page.getByRole('switch', { name: 'Notifications' }).check();
await page.getByRole('tab', { name: 'Billing' }).click();
await page.getByRole('checkbox', { name: 'Select Driveway' }).check();
await page.getByRole('button', { name: 'Delete' }).click();
await expect(page.getByRole('dialog')).toBeVisible();`,
      label: 'settings.test.ts',
      lang: 'ts',
    },
    coda: "Testers are for Playwright. In Cypress, WebdriverIO or Vitest's browser mode, do what a tester does yourself: open the element, then find its Option or Menu Item by role. [Get started](get-started/#testing) has more on testing in a browser.",
  },
];
