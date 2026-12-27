import { expect, test } from '../playwright/test.js';

test(
  'shows the content a server rendered before its module loads',
  { tag: '@miscellaneous' },
  async ({ page, renderOnServer }) => {
    await renderOnServer(`
      <slab-text-field label="Name" value="Ada"></slab-text-field>
      <slab-checkbox label="On" checked></slab-checkbox>
      <slab-checkbox label="Off"></slab-checkbox>
      <slab-disclosure label="Open" open>Open content</slab-disclosure>
      <slab-disclosure label="Closed">Closed content</slab-disclosure>
      <slab-highlight query="b">Highlighted</slab-highlight>
      <slab-date-picker label="Date" value="2026-01-02"></slab-date-picker>
      <slab-month-field label="Month" value="2026-03"></slab-month-field>
    `);

    await expect(page.getByLabel('Name')).toHaveValue('Ada');
    await expect(page.getByLabel('On', { exact: true })).toBeChecked();
    await expect(page.getByLabel('Off')).not.toBeChecked();

    const contents = page.locator('slab-disclosure [part="content"]');
    await expect(contents.nth(0)).toBeVisible();
    await expect(contents.nth(1)).toBeHidden();

    await expect(page.getByText('Highlighted')).toBeVisible();

    await expect(page.getByRole('textbox', { name: 'Date' })).toHaveValue(
      '2026-01-02',
    );

    await expect(page.getByRole('grid')).toBeHidden();
    await expect(page.getByRole('combobox')).toHaveValue('3');
    await expect(page.getByRole('spinbutton')).toHaveValue('2026');
  },
);

test(
  'keeps what was typed, the selection and focus',
  { tag: '@miscellaneous' },
  async ({ page, renderOnServer }) => {
    const loadComponents = await renderOnServer(
      `<slab-text-field label="Name" value="Ada"></slab-text-field>
       <slab-text-field label="Untouched" value="Grace"></slab-text-field>`,
    );

    const host = page.locator('slab-text-field').first();
    const input = page.getByLabel('Name');

    await input.fill('Ada Lovelace');

    await input.evaluate((element: HTMLInputElement) => {
      element.setSelectionRange(1, 3, 'backward');
    });

    await expect(host).toDispatchEvents(loadComponents, [
      { bubbles: true, composed: true, type: 'input' },
      { bubbles: true, composed: true, type: 'change' },
    ]);

    await expect(host).toHaveJSProperty('value', 'Ada Lovelace');
    await expect(input).toHaveValue('Ada Lovelace');
    await expect(input).toBeFocused();
    await expect(input).toHaveJSProperty('selectionStart', 1);
    await expect(input).toHaveJSProperty('selectionEnd', 3);
    await expect(page.getByLabel('Untouched')).toHaveValue('Grace');
  },
);

test(
  'keeps what was checked, chosen and opened',
  { tag: '@miscellaneous' },
  async ({ page, renderOnServer }) => {
    const loadComponents = await renderOnServer(`
      <slab-checkbox label="Check"></slab-checkbox>
      <slab-checkbox label="Uncheck" checked></slab-checkbox>
      <slab-rating label="Rating" value="2"></slab-rating>
      <slab-slider label="Slider" value="20"></slab-slider>
      <slab-textarea label="Textarea"></slab-textarea>
      <slab-pin-input label="PIN" length="4"></slab-pin-input>
      <slab-disclosure label="Open it">Content</slab-disclosure>
      <slab-disclosure label="Close it" open>Content</slab-disclosure>
      <slab-month-field label="Month"></slab-month-field>
    `);

    await page.getByLabel('Check', { exact: true }).check();
    await page.getByLabel('Uncheck').uncheck();
    await page.locator('slab-rating').getByRole('radio').nth(3).check();
    await page.getByLabel('Slider').fill('70');
    await page.getByLabel('Textarea').fill('Text');
    await page.getByText('Open it').click();
    await page.getByText('Close it').click();

    await page
      .locator('slab-month-field')
      .getByRole('combobox')
      .selectOption('5');

    const pin = page.locator('slab-pin-input').getByRole('textbox');
    await pin.nth(0).fill('1');
    await pin.nth(1).fill('2');

    await loadComponents();

    await expect(page.locator('slab-checkbox').nth(0)).toHaveJSProperty(
      'checked',
      true,
    );

    await expect(page.locator('slab-checkbox').nth(1)).toHaveJSProperty(
      'checked',
      false,
    );

    await expect(page.locator('slab-rating')).toHaveJSProperty('value', '4');
    await expect(page.locator('slab-slider')).toHaveJSProperty('value', '70');

    await expect(page.locator('slab-textarea')).toHaveJSProperty(
      'value',
      'Text',
    );

    await expect(page.locator('slab-pin-input')).toHaveJSProperty(
      'value',
      '12',
    );

    await expect(page.locator('slab-disclosure').nth(0)).toHaveJSProperty(
      'open',
      true,
    );

    await expect(page.locator('slab-disclosure').nth(1)).toHaveJSProperty(
      'open',
      false,
    );

    await expect(
      page.locator('slab-month-field').getByRole('combobox'),
    ).toHaveValue('5');
  },
);

test(
  "keeps focus on a control that isn't a field",
  { tag: '@miscellaneous' },
  async ({ page, renderOnServer }) => {
    const loadComponents = await renderOnServer(
      '<slab-disclosure label="Label">Content</slab-disclosure>',
    );

    await page.locator('summary').focus();
    await loadComponents();

    await expect(page.locator('summary')).toBeFocused();
  },
);

test(
  "renders without what was typed when `server-rendering.js` isn't imported",
  { tag: '@miscellaneous' },
  async ({ page, renderOnServer }) => {
    const loadComponents = await renderOnServer(
      '<slab-text-field label="Name" value="Ada"></slab-text-field>',
      { keepsInput: false },
    );

    await page.getByLabel('Name').fill('Ada Lovelace');
    await loadComponents();

    await expect(page.getByLabel('Name')).toHaveCount(1);
    await expect(page.getByLabel('Name')).toHaveValue('Ada');
  },
);

test(
  "ignores a control that's gone once its module loads",
  { tag: '@miscellaneous' },
  async ({ page, renderOnServer }) => {
    const loadComponents = await renderOnServer(
      '<slab-search-field label="Search" value="Ada"></slab-search-field>',
    );

    await expect(page.getByRole('button')).toHaveCount(1);

    await page.locator('slab-search-field').evaluate((element) => {
      element.removeAttribute('value');
    });

    await loadComponents();

    await expect(page.getByRole('button')).toHaveCount(0);
    await expect(page.getByRole('searchbox')).toHaveValue('');
  },
);

test(
  'works on a page that loads the hydration Lit elements need',
  { tag: '@miscellaneous' },
  async ({ page, renderOnServer }) => {
    const loadComponents = await renderOnServer(
      '<slab-text-field label="Name" value="Ada"></slab-text-field>',
    );

    await page.addScriptTag({
      type: 'module',
      url: '/node_modules/@lit-labs/ssr-client/lit-element-hydrate-support.js',
    });

    await loadComponents();

    await expect(page.getByLabel('Name')).toHaveCount(1);
    await expect(page.getByLabel('Name')).toHaveValue('Ada');
  },
);

test(
  'leaves focus where it is when a field typed in before it is not focused',
  { tag: '@miscellaneous' },
  async ({ page, renderOnServer }) => {
    const loadComponents = await renderOnServer(`
      <slab-pin-input label="PIN" length="4"></slab-pin-input>
      <slab-combobox label="Fruit">
        <slab-option label="Banana" value="banana"></slab-option>
      </slab-combobox>
      <slab-text-field label="Name"></slab-text-field>
    `);

    const pin = page.locator('slab-pin-input').getByRole('textbox');

    await pin.nth(0).fill('1');
    await pin.nth(1).fill('2');
    await page.locator('slab-combobox input').fill('Ban');
    await page.getByLabel('Name').fill('Ad');

    await expect(page.locator('slab-pin-input')).toDispatchEvents(
      loadComponents,
      [
        { bubbles: true, composed: true, type: 'input' },
        { bubbles: true, composed: true, type: 'input' },
        { bubbles: true, composed: true, type: 'change' },
      ],
    );

    await expect(page.getByLabel('Name')).toBeFocused();

    await expect(page.locator('slab-pin-input')).toHaveJSProperty(
      'value',
      '12',
    );

    // As it is when someone types in one and leaves it.
    await expect(page.locator('slab-combobox')).toHaveJSProperty('open', false);
  },
);

test(
  'keeps focus on what can be focused but is not a native control',
  { tag: '@miscellaneous' },
  async ({ page, renderOnServer }) => {
    const loadComponents = await renderOnServer(`
      <slab-select label="Fruit">
        <slab-option label="Banana" value="banana"></slab-option>
      </slab-select>
    `);

    const select = page.getByRole('combobox');

    await select.focus();
    await loadComponents();

    await expect(select).toBeFocused();
  },
);

test(
  "removes a server's shadow root from an element that already has its own",
  { tag: '@miscellaneous' },
  async ({ page, renderOnServer }) => {
    await renderOnServer(
      '<slab-steps label="Steps"><slab-steps-step label="One"></slab-steps-step></slab-steps>',
    );

    // Streams the page again, with the component running before its markup
    // arrives. Holding up a real response instead isn't reliable, because
    // browsers differ in whether modules run while the parser waits.
    await page.evaluate(
      async (modules) => {
        const response = await fetch(location.href);
        const html = await response.text();

        document.open();

        for (const module of modules) {
          await import(module);
        }

        document.write(html);
        document.close();
      },
      ['/src/server-rendering.ts', '/src/steps.ts'],
    );

    await expect(page.locator('slab-steps')).toHaveJSProperty(
      'childElementCount',
      1,
    );

    await expect(page.locator('slab-steps > template')).toHaveCount(0);
  },
);
