import { html } from 'lit';
import { expect, test } from './playwright/test.js';

test(
  'is submitted on Enter in a Text Field',
  { tag: '@keyboard' },
  async ({ addEventListener, render, page }) => {
    await render(
      () => html`
        <slab-form>
          <slab-text-field label="Label"></slab-text-field>
        </slab-form>
      `,
    );

    const host = page.locator('slab-form');

    // Otherwise the form navigates and takes the page with it.
    await addEventListener(host, 'submit', { preventDefault: true });

    await expect(host).toDispatchEvents(
      () => page.getByRole('textbox').press('Enter'),
      [{ type: 'submit' }],
    );
  },
);

test(
  'is submitted on Enter with its first submit button',
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await render(
      () => html`
        <form>
          <slab-text-field label="Label"></slab-text-field>
          <button id="first">Save</button><button id="second">Publish</button>
        </form>
      `,
    );

    const submitters = await page.evaluateHandle(() => {
      const submitters: (string | undefined)[] = [];

      document.querySelector('form')?.addEventListener('submit', (event) => {
        event.preventDefault();
        submitters.push(event.submitter?.id);
      });

      return submitters;
    });

    await page.getByRole('textbox').press('Enter');

    expect(await submitters.jsonValue()).toStrictEqual(['first']);
  },
);

test(
  'is not submitted on Enter while its first submit button is disabled',
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await render(
      () => html`
        <form>
          <slab-text-field label="Label"></slab-text-field>
          <button disabled id="first">Save</button
          ><button id="second">Publish</button>
        </form>
      `,
    );

    const submitters = await page.evaluateHandle(() => {
      const submitters: (string | undefined)[] = [];

      document.querySelector('form')?.addEventListener('submit', (event) => {
        event.preventDefault();
        submitters.push(event.submitter?.id);
      });

      return submitters;
    });

    await page.getByRole('textbox').press('Enter');

    expect(await submitters.jsonValue()).toStrictEqual([]);
  },
);

test(
  'is submitted on Enter with a submit input',
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await render(
      () => html`
        <form>
          <slab-checkbox label="Label"></slab-checkbox>
          <button type="button">Cancel</button
          ><input id="submit" type="submit" />
        </form>
      `,
    );

    const submitters = await page.evaluateHandle(() => {
      const submitters: (string | undefined)[] = [];

      document.querySelector('form')?.addEventListener('submit', (event) => {
        event.preventDefault();
        submitters.push(event.submitter?.id);
      });

      return submitters;
    });

    await page.getByRole('checkbox').press('Enter');

    expect(await submitters.jsonValue()).toStrictEqual(['submit']);
  },
);
