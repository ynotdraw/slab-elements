import { html } from 'lit';
import { expect, test } from './playwright/test.js';
import type Marquee from './marquee.js';

test('is accessible', { tag: '@accessibility' }, async ({ render, page }) => {
  await render(
    () =>
      html`<slab-marquee label="Sponsors" style="inline-size: 400px">
        <a href="#acme">Acme</a>
        <a href="#globex">Globex</a>
      </slab-marquee>`,
  );

  await expect(page).toBeAccessible('slab-marquee');
});

test(
  'is a marquee whose content is read once, after a button that stops it',
  { tag: '@accessibility' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-marquee label="Sponsors" style="inline-size: 400px">
          <a href="#acme">Acme</a>
          <a href="#globex">Globex</a>
        </slab-marquee>`,
    );

    await expect(page.locator('slab-marquee')).toMatchAriaSnapshot(`
      - button "Stop scrolling"
      - marquee "Sponsors":
        - link "Acme"
        - link "Globex"
    `);
  },
);

test(
  'names its button by its labels when icons are slotted in place of them',
  { tag: '@accessibility' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-marquee
          start-label="Play"
          stop-label="Pause"
          style="inline-size: 400px"
        >
          <span>One</span>
          <svg aria-hidden="true" slot="start-icon"></svg>
          <svg aria-hidden="true" slot="stop-icon"></svg>
        </slab-marquee>`,
    );

    const host = page.locator('slab-marquee');

    await expect(host.getByRole('button')).toHaveAccessibleName('Pause');

    await host.evaluate((element: Marquee) => {
      element.stop();
    });

    await expect(host.getByRole('button')).toHaveAccessibleName('Play');
  },
);
