// TEMP: diagnosing Firefox right-to-left anchor positioning. Not to merge.
import { html } from 'lit';
import { expect, test } from './playwright/test.js';

test('DIAG grid', { tag: '@miscellaneous' }, async ({ render, page, browserName }) => {
  await render(
    () =>
      html`<div dir="rtl" style="display: grid; place-items: center; block-size: 100vh;">
        <slab-popover open>
          <button slot="anchor" style="inline-size: 16rem;">Anchor</button>
          <span style="display: block; inline-size: 2rem;">Content</span>
        </slab-popover>
      </div>`,
  );

  const results = await page.evaluate(() => {
    const host = document.querySelector('slab-popover')!;
    const element = host.shadowRoot!.querySelector<HTMLElement>('[part~="popover"]')!;
    const anchor = host.querySelector('button')!.getBoundingClientRect();
    const out: Record<string, unknown> = { anchor: [anchor.x, anchor.right] };
    const cases: Record<string, string> = {
      center: 'position-area: bottom;',
      spanLeft: 'position-area: bottom span-left;',
      spanRight: 'position-area: bottom span-right;',
      spanLeftRight0: 'position-area: bottom span-left; right: 0;',
      spanLeftLtr: 'position-area: bottom span-left; direction: ltr;',
      xStart: 'position-area: bottom span-x-start;',
      inlineStart: 'position-area: block-end span-inline-start;',
      selfInlineStart: 'position-area: block-end span-self-inline-start;',
      leftArea: 'position-area: bottom left;',
      noArea: '',
    };
    for (const [name, style] of Object.entries(cases)) {
      element.setAttribute('style', style);
      const box = element.getBoundingClientRect();
      out[name] = [box.x, box.right, getComputedStyle(element).getPropertyValue('position-area')];
    }
    return out;
  });

  // eslint-disable-next-line no-console
  console.log('DIAG', 'grid', browserName, JSON.stringify(results));
  expect(true).toBe(true);
});

test('DIAG block', { tag: '@miscellaneous' }, async ({ render, page, browserName }) => {
  await render(
    () =>
      html`<div dir="rtl" style="padding: 20rem;">
        <slab-popover open>
          <button slot="anchor" style="inline-size: 16rem;">Anchor</button>
          <span style="display: block; inline-size: 2rem;">Content</span>
        </slab-popover>
      </div>`,
  );

  const results = await page.evaluate(() => {
    const host = document.querySelector('slab-popover')!;
    const element = host.shadowRoot!.querySelector<HTMLElement>('[part~="popover"]')!;
    const anchor = host.querySelector('button')!.getBoundingClientRect();
    const out: Record<string, unknown> = { anchor: [anchor.x, anchor.right] };
    const cases: Record<string, string> = {
      center: 'position-area: bottom;',
      spanLeft: 'position-area: bottom span-left;',
      spanRight: 'position-area: bottom span-right;',
      spanLeftRight0: 'position-area: bottom span-left; right: 0;',
      spanLeftLtr: 'position-area: bottom span-left; direction: ltr;',
      xStart: 'position-area: bottom span-x-start;',
      inlineStart: 'position-area: block-end span-inline-start;',
      selfInlineStart: 'position-area: block-end span-self-inline-start;',
      leftArea: 'position-area: bottom left;',
      noArea: '',
    };
    for (const [name, style] of Object.entries(cases)) {
      element.setAttribute('style', style);
      const box = element.getBoundingClientRect();
      out[name] = [box.x, box.right, getComputedStyle(element).getPropertyValue('position-area')];
    }
    return out;
  });

  // eslint-disable-next-line no-console
  console.log('DIAG', 'block', browserName, JSON.stringify(results));
  expect(true).toBe(true);
});

test('DIAG html', { tag: '@miscellaneous' }, async ({ render, page, browserName }) => {
  await render(
    () =>
      html`<div style="display: grid; place-items: center; block-size: 100vh;">
        <slab-popover open>
          <button slot="anchor" style="inline-size: 16rem;">Anchor</button>
          <span style="display: block; inline-size: 2rem;">Content</span>
        </slab-popover>
      </div>`,
  );

  await page.evaluate(() => {
    document.documentElement.dir = 'rtl';
  });

  const results = await page.evaluate(() => {
    const host = document.querySelector('slab-popover')!;
    const element = host.shadowRoot!.querySelector<HTMLElement>('[part~="popover"]')!;
    const anchor = host.querySelector('button')!.getBoundingClientRect();
    const out: Record<string, unknown> = { anchor: [anchor.x, anchor.right] };
    const cases: Record<string, string> = {
      center: 'position-area: bottom;',
      spanLeft: 'position-area: bottom span-left;',
      spanRight: 'position-area: bottom span-right;',
      spanLeftRight0: 'position-area: bottom span-left; right: 0;',
      spanLeftLtr: 'position-area: bottom span-left; direction: ltr;',
      xStart: 'position-area: bottom span-x-start;',
      inlineStart: 'position-area: block-end span-inline-start;',
      selfInlineStart: 'position-area: block-end span-self-inline-start;',
      leftArea: 'position-area: bottom left;',
      noArea: '',
    };
    for (const [name, style] of Object.entries(cases)) {
      element.setAttribute('style', style);
      const box = element.getBoundingClientRect();
      out[name] = [box.x, box.right, getComputedStyle(element).getPropertyValue('position-area')];
    }
    return out;
  });

  // eslint-disable-next-line no-console
  console.log('DIAG', 'html', browserName, JSON.stringify(results));
  expect(true).toBe(true);
});

