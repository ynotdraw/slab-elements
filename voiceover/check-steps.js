// Walks scripts.json's keys in Chromium with the repository's Playwright and
// prints what has focus after each step, to check that a script's keys do
// what it thinks before a VoiceOver run. Serve the page first, as README.md
// says.
//
//   node voiceover/check-steps.js [component ...]

import { chromium } from '@playwright/test';
import scripts from './scripts.json' with { type: 'json' };

const only = process.argv.slice(2);

// scripts.json names keys the way run.js presses them on a Mac.
const keys = {
  Cmd: 'Meta',
  Ctrl: 'Control',
  Down: 'ArrowDown',
  Left: 'ArrowLeft',
  Right: 'ArrowRight',
  Space: ' ',
  Up: 'ArrowUp',
};

const browser = await chromium.launch();
const page = await browser.newPage();

// The focused element, through shadow roots, and its active descendant.
const describeFocus = () =>
  page.evaluate(() => {
    let element = document.activeElement;

    while (element?.shadowRoot?.activeElement) {
      element = element.shadowRoot.activeElement;
    }

    if (!element) {
      return 'nothing';
    }

    // It runs in the page, so it can't use what's outside this function.
    // eslint-disable-next-line unicorn/consistent-function-scoping
    const trim = (text) =>
      text?.replaceAll(/\s+/g, ' ').trim().slice(0, 60) ?? '';

    const id = element.getAttribute('aria-activedescendant');

    const active =
      element.ariaActiveDescendantElement ??
      (id ? element.getRootNode().getElementById?.(id) : undefined);

    const name =
      element.getAttribute('aria-label') ?? element.labels?.[0]?.textContent;

    return [
      `${element.localName}[role=${element.getAttribute('role') ?? ''}]`,
      `name="${trim(name)}"`,
      `text="${trim(element.textContent)}"`,
      `value="${trim(element.value)}"`,
      active ? `active="${trim(active.textContent)}"` : '',
      `selected=${element.getAttribute('aria-selected') ?? ''}`,
      `expanded=${element.getAttribute('aria-expanded') ?? ''}`,
    ]
      .filter(Boolean)
      .join(' ');
  });

for (const [component, { steps }] of Object.entries(scripts)) {
  if (only.length > 0 && !only.includes(component)) {
    continue;
  }

  await page.goto(`http://localhost:6010/?c=${component}`);
  await page.waitForSelector('html[data-ready]');
  await page.waitForTimeout(300);

  console.log(`=== ${component}`);

  for (const step of steps) {
    for (const key of step.keys) {
      if (key.startsWith('Type:')) {
        await page.keyboard.type(key.slice('Type:'.length));
      } else if (key.startsWith('Wait:')) {
        await page.waitForTimeout(Number(key.slice('Wait:'.length)));
      } else if (!key.startsWith('VO+')) {
        // VoiceOver's own keys do nothing without VoiceOver.
        await page.keyboard.press(
          key
            .split('+')
            .map((part) => keys[part] ?? part)
            .join('+'),
        );
      }

      await page.waitForTimeout(150);
    }

    console.log(
      `  ${step.keys.join(' ')} -> ${await describeFocus()} [expect ${(step.expect ?? []).join(', ')}]`,
    );
  }
}

await browser.close();
