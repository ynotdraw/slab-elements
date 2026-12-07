// Page objects for testing pages that use Slab with Playwright, so a test
// can say "pick Banana from the Fruit Select" rather than spell out every
// click and key press, and keep working when Slab's internals change.
//
// It runs in Node.js, in your tests, and nothing in Slab imports it, so it
// never reaches an app's bundle. It imports only Playwright's types, so it
// adds nothing at runtime either.
//
// Each tester takes a locator for a Slab element and drives it the way a user
// would: with the mouse by default, or with the keyboard when `interaction`
// is "keyboard". They wait as Playwright's own actions do, so there's nothing
// to wait for after one. Assert on what they leave behind with Playwright's
// `expect()`, through the locators each one exposes.

import type { Locator } from '@playwright/test';

/** How a tester drives its element. */
export type Interaction = 'keyboard' | 'mouse';

export interface TesterOptions {
  /** "mouse", the default, clicks. "keyboard" uses only the keys. */
  interaction?: Interaction;
}

/**
 * An Option to select, as Playwright's `selectOption()` takes one: a string,
 * which matches an Option's value or its label, or an object that matches its
 * value, its label, or its index among all of the element's Options.
 */
export type OptionMatcher =
  string | { index?: number; label?: string; value?: string };

// Presses keys until `target` is the active item among `items`, as a user
// moves through an Option list or a menu while focus stays put and
// `aria-activedescendant` follows. Throws when it can't get there, such as
// when the item is disabled.
async function moveTo({
  items,
  next = 'ArrowDown',
  previous = 'ArrowUp',
  target,
}: {
  items: Locator;
  next?: string;
  previous?: string;
  target: Locator;
}): Promise<void> {
  const page = items.page();
  const handle = await target.elementHandle();

  // Never more presses than there are items, plus one to start from none.
  const limit = (await items.count()) + 1;

  let last = -1;

  for (let index = 0; index <= limit; index++) {
    const position = await items.evaluateAll((elements, element) => {
      return {
        // The last one, since a submenu's Menu Item that opened it stays
        // active in its parent, before the submenu's own.
        activeIndex: elements.findLastIndex((item) => {
          return item.matches(':state(active)');
        }),
        targetIndex: elements.indexOf(element),
      };
    }, handle);

    if (position.targetIndex === -1) {
      break;
    }

    if (position.activeIndex === position.targetIndex) {
      await handle.dispose();

      return;
    }

    // A press that didn't move means the end, or a disabled item, is in the
    // way.
    if (position.activeIndex !== -1 && position.activeIndex === last) {
      break;
    }

    last = position.activeIndex;

    await page.keyboard.press(
      position.activeIndex < position.targetIndex ? next : previous,
    );
  }

  await handle.dispose();

  throw new Error(
    'Could not move to the item with the keyboard. Is it disabled or hidden?',
  );
}

// Finds the indexes of the Options matching each matcher, among `options`,
// with Option's own `value` and `text`.
async function indexesOf(
  options: Locator,
  matchers: OptionMatcher[],
): Promise<number[]> {
  const indexes = await options.evaluateAll((elements, matchers) => {
    const all = elements as (Element & { text?: string; value?: string })[];

    return matchers.map((matcher) => {
      return all.findIndex((option, index) => {
        const label = (option.text ?? option.textContent ?? '').trim();

        if (typeof matcher === 'string') {
          return option.value === matcher || label === matcher;
        }

        return (
          (matcher.index === undefined || matcher.index === index) &&
          (matcher.label === undefined || matcher.label === label) &&
          (matcher.value === undefined || matcher.value === option.value)
        );
      });
    });
  }, matchers);

  const missing = matchers.filter((_, index) => indexes[index] === -1);

  if (missing.length > 0) {
    throw new Error(`No Option matches ${JSON.stringify(missing)}.`);
  }

  return indexes;
}

function isSelected(option: Locator): Promise<boolean> {
  return option.evaluate((element) => element.matches(':state(selected)'));
}

function isRightToLeft(locator: Locator): Promise<boolean> {
  return locator.evaluate((element) => element.matches(':dir(rtl)'));
}

function toArray<Type>(value: Type | Type[]): Type[] {
  return Array.isArray(value) ? value : [value];
}

// Select, Combobox and Listbox select Options the same way. Only how they
// open and how focus gets to their Options differ.
abstract class OptionsTester {
  /** How it's driven. */
  readonly interaction: Interaction;

  /** The element: the Select, Combobox or Listbox. */
  readonly root: Locator;

  /** Every Option, in order, including any that are hidden or filtered out. */
  get options(): Locator {
    return this.root.locator('[role="option"]');
  }

  /** What happens after every Option is chosen with `multiple`. */
  protected abstract afterSelect(): Promise<void>;

  /** What happens before an Option is chosen, such as opening. */
  protected abstract beforeSelect(): Promise<void>;

  /** Chooses an Option the way the user would. */
  protected abstract choose(option: Locator): Promise<void>;

  /** The Option matching `matcher`, as `selectOption()` matches one. */
  option(matcher: OptionMatcher): Locator {
    if (typeof matcher === 'string') {
      return this.options
        .and(this.root.locator(`[value=${JSON.stringify(matcher)}]`))
        .or(
          this.root.getByRole('option', {
            exact: true,
            includeHidden: true,
            name: matcher,
          }),
        )
        .first();
    }

    if (matcher.index !== undefined) {
      return this.options.nth(matcher.index);
    }

    return this.root.getByRole('option', {
      exact: true,
      includeHidden: true,
      name: matcher.label,
    });
  }

  /**
   * Selects the Options that match, as Playwright's `selectOption()` does a
   * `<select>`'s. With `multiple`, they're the only Options left selected:
   * each one that isn't yet is toggled on, and each other one toggled off.
   * Otherwise only the first is selected.
   */
  async selectOption(matchers: OptionMatcher | OptionMatcher[]): Promise<void> {
    const indexes = await indexesOf(this.options, toArray(matchers));

    const isMultiple = await this.root.evaluate((element) => {
      return element.hasAttribute('multiple');
    });

    if (!isMultiple) {
      await this.beforeSelect();
      const [first = 0] = indexes;

      await this.choose(this.options.nth(first));

      return;
    }

    await this.beforeSelect();

    const count = await this.options.count();

    for (let index = 0; index < count; index++) {
      const option = this.options.nth(index);
      const isWanted = indexes.includes(index);

      if ((await isSelected(option)) !== isWanted) {
        await this.choose(option);
      }
    }

    await this.afterSelect();
  }

  constructor(root: Locator, { interaction = 'mouse' }: TesterOptions = {}) {
    this.root = root;
    this.interaction = interaction;
  }
}

/**
 * Drives a Select.
 *
 * ```ts
 * const select = new SelectTester(page.locator('slab-select[label="Fruit"]'));
 *
 * await select.selectOption('Banana');
 * await expect(select.trigger).toHaveText('Banana');
 * ```
 */
export class SelectTester extends OptionsTester {
  /** The element with `role="combobox"` that opens it. */
  get trigger(): Locator {
    return this.root.locator('[part~="combobox"]');
  }

  /** The listbox the Options are in. */
  get listbox(): Locator {
    return this.root.locator('[part~="listbox"]');
  }

  protected override async afterSelect(): Promise<void> {
    await this.close();
  }

  protected override async beforeSelect(): Promise<void> {
    await this.open();
  }

  protected override async choose(option: Locator): Promise<void> {
    if (this.interaction === 'keyboard') {
      await moveTo({ items: this.options, target: option });
      await this.trigger.press('Enter');
    } else {
      await option.click();
    }
  }

  /**
   * Closes it if it's open, without selecting anything. With Escape either
   * way, as a click outside it would also land on whatever is there.
   */
  async close(): Promise<void> {
    if (await this.#isOpen()) {
      await this.trigger.press('Escape');
    }
  }

  /**
   * Opens it if it's closed: with a click, or by focusing it and pressing
   * Alt with the Down arrow, which opens it without moving.
   */
  async open(): Promise<void> {
    if (await this.#isOpen()) {
      return;
    }

    if (this.interaction === 'keyboard') {
      await this.trigger.focus();
      await this.trigger.press('Alt+ArrowDown');
    } else {
      await this.trigger.click();
    }
  }

  #isOpen(): Promise<boolean> {
    return this.root.evaluate((element) => element.matches(':state(open)'));
  }
}

/**
 * Drives a Combobox.
 *
 * ```ts
 * const combobox = new ComboboxTester(page.locator('slab-combobox'));
 *
 * await combobox.selectOption('Banana');
 * await expect(combobox.input).toHaveValue('Banana');
 * ```
 *
 * To pick from what's left after typing, as a user does, type with
 * `search()` first and then select.
 */
export class ComboboxTester extends OptionsTester {
  /** The input. */
  get input(): Locator {
    return this.root.locator('[part~="input"]');
  }

  /** The listbox the Options are in. */
  get listbox(): Locator {
    return this.root.locator('[part~="listbox"]');
  }

  /** The tags of a Combobox with `multiple`, each a button that removes it. */
  get tags(): Locator {
    return this.root.locator('[part~="tag"]');
  }

  protected override async afterSelect(): Promise<void> {
    await this.close();
  }

  protected override async beforeSelect(): Promise<void> {
    await this.open();
  }

  protected override async choose(option: Locator): Promise<void> {
    // Choosing an Option closes it without `multiple`.
    await this.open();

    if (this.interaction === 'keyboard') {
      await moveTo({ items: this.options, target: option });
      await this.input.press('Enter');
    } else {
      await option.click();
    }
  }

  /**
   * Closes it if it's open, without selecting anything. With Escape either
   * way, since there's nothing of its own to click.
   */
  async close(): Promise<void> {
    if (await this.#isOpen()) {
      await this.input.press('Escape');
    }
  }

  /**
   * Opens it if it's closed: with a click in the input, or with Alt and the
   * Down arrow there, which opens it without moving.
   */
  async open(): Promise<void> {
    if (await this.#isOpen()) {
      return;
    }

    if (this.interaction === 'keyboard') {
      await this.input.focus();
      await this.input.press('Alt+ArrowDown');
    } else {
      await this.input.click();
    }
  }

  /**
   * Removes a selected value of a Combobox with `multiple`, by its tag's
   * text: with a click on the tag, or with Delete once it's focused.
   */
  async removeTag(text: string): Promise<void> {
    const tag = this.tags.filter({ hasText: text }).first();

    if (this.interaction === 'keyboard') {
      await tag.focus();
      await tag.press('Delete');
    } else {
      await tag.click();
    }
  }

  /**
   * Types `text` into the input, replacing what's there, which filters the
   * Options and opens it. Each character is typed as a key press, so "search"
   * is dispatched as it would be for a user.
   */
  async search(text: string): Promise<void> {
    await this.input.clear();
    await this.input.pressSequentially(text);
  }

  #isOpen(): Promise<boolean> {
    return this.root.evaluate((element) => element.matches(':state(open)'));
  }
}

/**
 * Drives a Listbox.
 *
 * ```ts
 * const listbox = new ListboxTester(page.locator('slab-listbox'));
 *
 * await listbox.selectOption(['one', 'three']);
 * ```
 */
export class ListboxTester extends OptionsTester {
  /** The element with `role="listbox"`, which takes focus. */
  get listbox(): Locator {
    return this.root.locator('[part~="listbox"]');
  }

  protected override async afterSelect(): Promise<void> {
    // Nothing to close.
  }

  protected override async beforeSelect(): Promise<void> {
    if (this.interaction === 'keyboard') {
      await this.listbox.focus();
    }
  }

  protected override async choose(option: Locator): Promise<void> {
    if (this.interaction === 'keyboard') {
      await moveTo({ items: this.options, target: option });
      await this.listbox.press('Space');
    } else {
      await option.click();
    }
  }
}

// Menu and Context Menu share their Menu Items and how they're chosen. Only
// how they open differs.
abstract class MenuItemsTester {
  /** How it's driven. */
  readonly interaction: Interaction;

  /** The element: the Menu or Context Menu. */
  readonly root: Locator;

  /**
   * The Menu Items that can be seen, of any type, in it and in any submenu
   * that's open.
   */
  get items(): Locator {
    return this.root
      .locator(
        '[role="menuitem"], [role="menuitemcheckbox"], [role="menuitemradio"]',
      )
      .filter({ visible: true });
  }

  /**
   * Opens it, then each submenu along `path`, and clicks the Menu Item at
   * the end of it, as `clickItem('Share', 'Email')`: with clicks, or by
   * moving to each with the arrow keys and pressing Enter. Clicking a Menu
   * Item closes the menu, as it does for a user.
   */
  async clickItem(...path: [string, ...string[]]): Promise<void> {
    await this.open();

    const page = this.root.page();
    let menu = this.root;

    for (const [index, name] of path.entries()) {
      const item = this.#itemIn(menu, name);

      if (this.interaction === 'keyboard') {
        await moveTo({ items: this.#itemsOf(menu), target: item });
        await page.keyboard.press('Enter');
      } else {
        await item.click();
      }

      // A submenu is the Menu whose anchor its Menu Item is.
      if (index < path.length - 1) {
        menu = item.locator('xpath=..');
      }
    }
  }

  /**
   * Closes it if it's open, and any submenu with it, with Escape. Escape
   * closes one submenu at a time, so it's pressed until every one is.
   */
  async close(): Promise<void> {
    while (await this.isOpen()) {
      await this.root.page().keyboard.press('Escape');
    }
  }

  /** Whether it's open. */
  isOpen(): Promise<boolean> {
    return this.root.evaluate((element) => element.matches(':state(open)'));
  }

  /**
   * The Menu Item at the end of `path`, a Menu Item's name followed by the
   * names of the submenus' Menu Items that lead to it, as `item('Share',
   * 'Email')`. It's only visible once its submenus are open.
   */
  item(...path: [string, ...string[]]): Locator {
    let menu = this.root;
    let item = this.#itemIn(menu, path[0]);

    for (const name of path.slice(1)) {
      menu = item.locator('xpath=..');
      item = this.#itemIn(menu, name);
    }

    return item;
  }

  /** Opens it the way a user would, if it's closed. */
  abstract open(): Promise<void>;

  constructor(root: Locator, { interaction = 'mouse' }: TesterOptions = {}) {
    this.root = root;
    this.interaction = interaction;
  }

  #itemIn(menu: Locator, name: string): Locator {
    const options = { exact: true, includeHidden: true, name };

    // The anchor of a submenu is one of its parent's Menu Items, not its own.
    return this.#itemsOf(menu)
      .and(
        menu
          .getByRole('menuitem', options)
          .or(menu.getByRole('menuitemcheckbox', options))
          .or(menu.getByRole('menuitemradio', options)),
      )
      .first();
  }

  #itemsOf(menu: Locator): Locator {
    return menu.locator(
      [
        // Its own. A submenu's anchor is its parent's.
        ':scope > [role^="menuitem"]:not([slot="anchor"])',
        // In a Menu Group.
        ':scope > [role="group"] > [role^="menuitem"]',
        // Anchoring a submenu, a nested Menu, which holds the submenu's own.
        ':scope > :not([role="group"]) > [role^="menuitem"][slot="anchor"]',
        // Anchoring a submenu in a Menu Group.
        ':scope > [role="group"] > * > [role^="menuitem"][slot="anchor"]',
      ].join(', '),
    );
  }
}

/**
 * Drives a Menu, and its submenus.
 *
 * ```ts
 * const menu = new MenuTester(page.locator('slab-menu'));
 *
 * await menu.clickItem('Share', 'Email');
 * ```
 */
export class MenuTester extends MenuItemsTester {
  /** What's slotted into `anchor`, which opens it. */
  get trigger(): Locator {
    return this.root.locator(':scope > [slot="anchor"]');
  }

  /**
   * Opens it if it's closed: with a click on its anchor, or by focusing the
   * anchor and pressing Enter, which opens it at its first Menu Item.
   */
  async open(): Promise<void> {
    if (await this.isOpen()) {
      return;
    }

    if (this.interaction === 'keyboard') {
      await this.trigger.focus();
      await this.trigger.press('Enter');
    } else {
      await this.trigger.click();
    }
  }
}

/**
 * Drives a Context Menu.
 *
 * ```ts
 * const menu = new ContextMenuTester(page.locator('slab-context-menu'));
 *
 * await menu.clickItem('Rename');
 * ```
 */
export class ContextMenuTester extends MenuItemsTester {
  /** What's slotted into `target`, where it opens. */
  get target(): Locator {
    return this.root.locator(':scope > [slot="target"]');
  }

  /**
   * Opens it if it's closed: with a right-click in the middle of its target,
   * or with Shift+F10 once its target has focus. With the keyboard, the
   * target has to be focusable, or hold the element that has focus.
   */
  async open(): Promise<void> {
    if (await this.isOpen()) {
      return;
    }

    if (this.interaction === 'keyboard') {
      const hasFocus = await this.target.evaluate((element) => {
        return element.matches(':focus-within');
      });

      if (!hasFocus) {
        await this.target.focus();
      }

      await this.root.page().keyboard.press('Shift+F10');
    } else {
      await this.target.click({ button: 'right' });
    }
  }
}

// Whole months from one "yyyy-mm-dd" day's to another's.
function monthsBetween(from: string, to: string): number {
  const [fromYear, fromMonth] = from.split('-').map(Number) as [number, number];
  const [toYear, toMonth] = to.split('-').map(Number) as [number, number];

  return (toYear - fromYear) * 12 + (toMonth - fromMonth);
}

// Days from one "yyyy-mm-dd" day to another, in UTC as Calendar counts them.
function daysBetween(from: string, to: string): number {
  return (Date.parse(to) - Date.parse(from)) / 86_400_000;
}

/**
 * Drives a Calendar, or the one in a Date Picker, Date Range Picker or Date
 * Time Picker. Days are ISO "yyyy-mm-dd" strings, as Calendar's are.
 *
 * ```ts
 * const calendar = new CalendarTester(page.locator('slab-calendar'));
 *
 * await calendar.selectDate('2026-10-12');
 * ```
 */
export class CalendarTester {
  /** How it's driven. */
  readonly interaction: Interaction;

  /** The Calendar. */
  readonly root: Locator;

  /** The month and year, or with `months` the first to the last. */
  get heading(): Locator {
    return this.root.locator('[part~="heading"]');
  }

  /** The button to the next month. */
  get nextButton(): Locator {
    return this.root.locator('[part~="next"]');
  }

  /** The button to the previous month. */
  get previousButton(): Locator {
    return this.root.locator('[part~="previous"]');
  }

  /** The day `date`, a "yyyy-mm-dd" string, once its month is shown. */
  day(date: string): Locator {
    return this.root.locator(`[part~="day"][data-date="${date}"]`);
  }

  /**
   * Shows the month `date` is in: with clicks on the previous and next
   * buttons, or by moving focus to the day with the keys a user would, Page
   * Up and Page Down by months, and the arrows by weeks and days.
   */
  async goTo(date: string): Promise<void> {
    await (this.interaction === 'keyboard'
      ? this.#focus(date)
      : this.#show(date));
  }

  /**
   * Selects the day `date`, a "yyyy-mm-dd" string, showing its month first:
   * with a click on it, or by moving focus to it and pressing Enter.
   */
  async selectDate(date: string): Promise<void> {
    await this.goTo(date);

    await (this.interaction === 'keyboard'
      ? this.day(date).press('Enter')
      : this.day(date).click());
  }

  /**
   * Selects a range of a Calendar with `range`, as two days in turn, the
   * first and then the last.
   */
  async selectRange(start: string, end: string): Promise<void> {
    await this.selectDate(start);
    await this.selectDate(end);
  }

  constructor(root: Locator, { interaction = 'mouse' }: TesterOptions = {}) {
    this.root = root;
    this.interaction = interaction;
  }

  // The keyboard way, through the tabbable day.
  async #focus(date: string): Promise<void> {
    const tabbable = this.root.locator('[part~="day"][tabindex="0"]');
    const page = this.root.page();
    const isRtl = await isRightToLeft(this.root);

    let last = '';

    // Generous, since every press but the last few moves a month or a year.
    for (let index = 0; index < 1000; index++) {
      const focused = (await tabbable.getAttribute('data-date')) ?? '';

      if (!(await tabbable.evaluate((element) => element.matches(':focus')))) {
        await tabbable.focus();
      }

      if (focused === date) {
        return;
      }

      if (focused === last) {
        break;
      }

      last = focused;

      const months = monthsBetween(focused, date);
      const days = daysBetween(focused, date);
      const forward = isRtl ? 'ArrowLeft' : 'ArrowRight';
      const back = isRtl ? 'ArrowRight' : 'ArrowLeft';

      let key: string;

      if (Math.abs(months) >= 12) {
        key = months > 0 ? 'Shift+PageDown' : 'Shift+PageUp';
      } else if (months !== 0 && Math.abs(days) > 31) {
        key = months > 0 ? 'PageDown' : 'PageUp';
      } else if (Math.abs(days) >= 7) {
        key = days > 0 ? 'ArrowDown' : 'ArrowUp';
      } else {
        key = days > 0 ? forward : back;
      }

      await page.keyboard.press(key);
    }

    throw new Error(
      `Could not move to ${date} with the keyboard. Is it before \`min\` or after \`max\`?`,
    );
  }

  // The mouse way, through the previous and next buttons.
  async #show(date: string): Promise<void> {
    for (let index = 0; index < 1000; index++) {
      if ((await this.day(date).count()) > 0) {
        return;
      }

      const first = await this.root
        .locator('[part~="day"]')
        .first()
        .getAttribute('data-date');

      const button =
        date < (first ?? '') ? this.previousButton : this.nextButton;

      if ((await button.getAttribute('aria-disabled')) === 'true') {
        break;
      }

      await button.click();
    }

    throw new Error(
      `Could not show ${date}. Is it before \`min\` or after \`max\`?`,
    );
  }
}

// What Date Picker, Date Range Picker and Date Time Picker share: a button
// that opens a Calendar in a popover.
abstract class PickerTester {
  /** The Calendar in the popover. */
  readonly calendar: CalendarTester;

  /** How it's driven. */
  readonly interaction: Interaction;

  /** The element. */
  readonly root: Locator;

  /** The button that opens and closes the popover. */
  get button(): Locator {
    return this.root.locator('[part~="button"]');
  }

  /** The popover the Calendar is in. */
  get popover(): Locator {
    return this.root.locator('[part~="popover"]');
  }

  /** Closes it if it's open, without picking anything, with Escape. */
  async close(): Promise<void> {
    if (await this.#isOpen()) {
      await this.root.page().keyboard.press('Escape');
    }
  }

  /**
   * Opens it if it's closed: with a click on its button, or with Alt and the
   * Down arrow in its first input.
   */
  async open(): Promise<void> {
    if (await this.#isOpen()) {
      return;
    }

    if (this.interaction === 'keyboard') {
      const input = this.root.locator('input').first();

      await input.focus();
      await input.press('Alt+ArrowDown');
    } else {
      await this.button.click();
    }
  }

  constructor(root: Locator, options: TesterOptions = {}) {
    this.root = root;
    this.interaction = options.interaction ?? 'mouse';

    this.calendar = new CalendarTester(
      root.locator('[part~="calendar"]'),
      options,
    );
  }

  #isOpen(): Promise<boolean> {
    return this.root.evaluate((element) => element.matches(':state(open)'));
  }
}

/**
 * Drives a Date Picker.
 *
 * ```ts
 * const picker = new DatePickerTester(page.locator('slab-date-picker'));
 *
 * await picker.selectDate('2026-10-12');
 * await expect(picker.input).toHaveValue('2026-10-12');
 * ```
 */
export class DatePickerTester extends PickerTester {
  /** The native `<input type="date">`. */
  get input(): Locator {
    return this.root.locator('[part~="input"]');
  }

  /**
   * Opens the calendar and picks the day `date`, a "yyyy-mm-dd" string,
   * which closes it.
   */
  async selectDate(date: string): Promise<void> {
    await this.open();
    await this.calendar.selectDate(date);
  }
}

/**
 * Drives a Date Range Picker.
 *
 * ```ts
 * const picker = new DateRangePickerTester(
 *   page.locator('slab-date-range-picker'),
 * );
 *
 * await picker.selectRange('2026-10-12', '2026-10-16');
 * ```
 */
export class DateRangePickerTester extends PickerTester {
  /** The native `<input type="date">` for the first day. */
  get startInput(): Locator {
    return this.root.locator('[part~="input"][part~="start"]');
  }

  /** The native `<input type="date">` for the last day. */
  get endInput(): Locator {
    return this.root.locator('[part~="input"][part~="end"]');
  }

  /**
   * Opens the calendar and picks the first and last days of a range, as
   * "yyyy-mm-dd" strings, which closes it.
   */
  async selectRange(start: string, end: string): Promise<void> {
    await this.open();
    await this.calendar.selectRange(start, end);
  }
}

/**
 * Drives a Date Time Picker.
 *
 * ```ts
 * const picker = new DateTimePickerTester(
 *   page.locator('slab-date-time-picker'),
 * );
 *
 * await picker.selectDateTime('2026-10-12T09:30');
 * ```
 */
export class DateTimePickerTester extends PickerTester {
  /** The native `<input type="datetime-local">`. */
  get input(): Locator {
    return this.root.locator('[part~="input"]');
  }

  /** The native `<input type="time">` in the popover. */
  get timeInput(): Locator {
    return this.root.locator('[part~="time"]');
  }

  /**
   * Opens the picker, picks the day and fills in the time of `dateTime`, a
   * "yyyy-mm-ddThh:mm" string, and closes it.
   */
  async selectDateTime(dateTime: string): Promise<void> {
    const [date = '', time = ''] = dateTime.split('T', 2);

    await this.open();
    await this.calendar.selectDate(date);
    await this.timeInput.fill(time);
    await this.close();
  }
}

/**
 * Drives a Tree. A Tree Item is named by its `path`: its own name after the
 * names of the Tree Items it's nested in, as `item('Documents', 'Taxes')`.
 *
 * ```ts
 * const tree = new TreeTester(page.locator('slab-tree'));
 *
 * await tree.select('Documents', 'Taxes');
 * ```
 */
export class TreeTester {
  /** How it's driven. */
  readonly interaction: Interaction;

  /** The Tree. */
  readonly root: Locator;

  /** The element with `role="tree"`, which takes focus. */
  get tree(): Locator {
    return this.root.locator('[part~="tree"]');
  }

  /**
   * Collapses the Tree Item at `path`, if it's expanded: with a click on it,
   * which also selects it, or with the Left arrow, Right in a right-to-left
   * Tree.
   */
  async collapse(...path: [string, ...string[]]): Promise<void> {
    await this.expand(...(path.slice(0, -1) as [string, ...string[]]));
    await this.#setExpanded(path, false);
  }

  /**
   * Unselects the Tree Item at `path` of a Tree with `multiple`, if it's
   * selected, as `select()` selects it.
   */
  async deselect(...path: [string, ...string[]]): Promise<void> {
    await this.#setSelected(path, false);
  }

  /**
   * Expands the Tree Item at `path`, and every one it's nested in, where
   * they're collapsed: with a click on each, which also selects it, as it
   * does for a user, or with the Right arrow, Left in a right-to-left Tree.
   */
  async expand(...path: [string, ...string[]]): Promise<void> {
    for (let index = 1; index <= path.length; index++) {
      await this.#setExpanded(
        path.slice(0, index) as [string, ...string[]],
        true,
      );
    }
  }

  /** The Tree Item at `path`. */
  item(...path: [string, ...string[]]): Locator {
    let item = this.root;

    for (const name of path) {
      item = item.locator(':scope > [role="treeitem"]').and(
        item.getByRole('treeitem', {
          exact: true,
          includeHidden: true,
          name,
        }),
      );
    }

    return item;
  }

  /**
   * Selects the Tree Item at `path`, expanding the Tree Items it's nested in
   * first, if it isn't selected: with a click, or by moving to it and
   * pressing Enter. With `multiple`, that toggles it on.
   */
  async select(...path: [string, ...string[]]): Promise<void> {
    await this.#setSelected(path, true);
  }

  constructor(root: Locator, { interaction = 'mouse' }: TesterOptions = {}) {
    this.root = root;
    this.interaction = interaction;
  }

  async #activate(item: Locator, key: string): Promise<void> {
    if (this.interaction === 'keyboard') {
      if (!(await this.tree.evaluate((element) => element.matches(':focus')))) {
        await this.tree.focus();
      }

      await moveTo({
        items: this.root.getByRole('treeitem'),
        target: item,
      });

      await this.tree.press(key);
    } else {
      // Its label, not its middle, which may be one of its children.
      await item.locator('[part~="label"]').first().click();
    }
  }

  async #setExpanded(
    path: [string, ...string[]],
    isExpanded: boolean,
  ): Promise<void> {
    const item = this.item(...path);

    const state = await item.evaluate((element) => {
      return {
        expanded: element.matches(':state(expanded)'),
        parent: element.matches(':state(parent)'),
      };
    });

    if (!state.parent || state.expanded === isExpanded) {
      return;
    }

    const isRtl = await isRightToLeft(this.root);
    const isRight = isExpanded !== isRtl;

    await this.#activate(item, isRight ? 'ArrowRight' : 'ArrowLeft');
  }

  async #setSelected(
    path: [string, ...string[]],
    isWanted: boolean,
  ): Promise<void> {
    if (path.length > 1) {
      await this.expand(...(path.slice(0, -1) as [string, ...string[]]));
    }

    const item = this.item(...path);

    if ((await isSelected(item)) !== isWanted) {
      await this.#activate(item, 'Enter');
    }
  }
}
