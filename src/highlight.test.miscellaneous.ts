import { html } from 'lit';
import { expect, test } from './playwright/test.js';

test('defines itself', { tag: '@miscellaneous' }, async ({ render, page }) => {
  await render(() => html`<slab-highlight></slab-highlight>`);

  await expect(page.locator('slab-highlight')).toBeInTheCustomElementRegistry(
    'slab-highlight',
  );
});

test(
  'marks each match of its query, ignoring case',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-highlight query="slab"
          >Slab on grade, poured as one slab.</slab-highlight
        >`,
    );

    const host = page.locator('slab-highlight');
    const marks = host.locator('mark');

    await expect(marks).toHaveText(['Slab', 'slab']);
    await expect(marks.first()).toHaveAttribute('part', 'mark');
    await expect(host).toHaveJSProperty('matchCount', 2);

    expect(
      await host.evaluate((element) =>
        // What's shown, without the text slotted out of sight.
        [...(element.shadowRoot?.childNodes ?? [])]
          .filter(
            (node) => node.nodeName !== 'SLOT' && node.nodeName !== '#comment',
          )
          .map((node) => node.textContent)
          .join(''),
      ),
    ).toBe('Slab on grade, poured as one slab.');
  },
);

test(
  'shows its text unmarked without a query',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(() => html`<slab-highlight>Slab on grade</slab-highlight>`);

    const host = page.locator('slab-highlight');

    await expect(host.locator('mark')).toHaveCount(0);
    await expect(host).toHaveJSProperty('matchCount', 0);
    await expect(host).toHaveJSProperty('query', '');

    expect(
      await host.evaluate((element) =>
        // What's shown, without the text slotted out of sight.
        [...(element.shadowRoot?.childNodes ?? [])]
          .filter(
            (node) => node.nodeName !== 'SLOT' && node.nodeName !== '#comment',
          )
          .map((node) => node.textContent)
          .join(''),
      ),
    ).toBe('Slab on grade');
  },
);

test(
  'marks again when its query changes',
  { tag: '@miscellaneous' },
  async ({ render, page, setAttribute, removeAttribute }) => {
    await render(
      () => html`<slab-highlight query="slab">Slab on grade</slab-highlight>`,
    );

    const host = page.locator('slab-highlight');

    await setAttribute(host, 'query', 'grade');
    await expect(host.locator('mark')).toHaveText(['grade']);

    await removeAttribute(host, 'query');
    await expect(host.locator('mark')).toHaveCount(0);
    await expect(host).toHaveJSProperty('query', '');
  },
);

test(
  'marks again when its text changes',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () => html`<slab-highlight query="slab">Slab on grade</slab-highlight>`,
    );

    const host = page.locator('slab-highlight');

    await host.evaluate((element) => {
      element.textContent = 'Stamped slab';
    });

    await expect(host.locator('mark')).toHaveText(['slab']);

    await host.evaluate((element) => {
      // The text node itself, as a framework changes it.
      (element.firstChild as Text).data = 'Slab, then another slab';
    });

    await expect(host.locator('mark')).toHaveText(['Slab', 'slab']);
  },
);

test(
  'reads the elements in it as their text',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-highlight query="on gr"
          ><b>Slab</b> on <i>grade</i></slab-highlight
        >`,
    );

    await expect(page.locator('slab-highlight mark')).toHaveText(['on gr']);
  },
);

test(
  'matches case with `match-case`',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-highlight match-case query="slab"
          >Slab on grade, poured as one slab.</slab-highlight
        >`,
    );

    await expect(page.locator('slab-highlight mark')).toHaveText(['slab']);
  },
);

test(
  'ignores accents, and marks them with their letters',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-highlight query="creme"
          >Crème brûlée, or crème with its accent apart</slab-highlight
        >`,
    );

    await expect(page.locator('slab-highlight mark')).toHaveText([
      'Crème',
      'crème',
    ]);
  },
);

test(
  'matches accents with `match-diacritics`',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-highlight match-diacritics query="crème"
          >Creme, crème, or crème with its accent apart</slab-highlight
        >`,
    );

    await expect(page.locator('slab-highlight mark')).toHaveText([
      'crème',
      'crème',
    ]);
  },
);

test(
  'matches whole words with `whole-words`',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-highlight whole-words query="slab"
          >Slab, slabs, sub_slab and slab-on-grade, then a slab</slab-highlight
        >`,
    );

    await expect(page.locator('slab-highlight mark')).toHaveText([
      'Slab',
      'slab',
      'slab',
    ]);
  },
);

test(
  'changes case in the language of the nearest `lang`',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<p lang="tr">
            <slab-highlight query="i">Isparta</slab-highlight>
          </p>
          <p lang="en">
            <slab-highlight query="i">Isparta</slab-highlight>
          </p>`,
    );

    // Turkish lowercases "I" to a dotless "ı", which isn't "i".
    await expect(page.locator('[lang="tr"] mark')).toHaveCount(0);
    await expect(page.locator('[lang="en"] mark')).toHaveText(['I']);
  },
);

test(
  'marks an accent at the very start with nothing',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () => html`<slab-highlight query="slab">́slab</slab-highlight>`,
    );

    await expect(page.locator('slab-highlight mark')).toHaveText(['slab']);
  },
);

test(
  "doesn't mark one character twice",
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    // "İ" lowercases to "i" and a dot above, two code units. Each "İ" here
    // ends one match and could start the next.
    await render(
      () =>
        html`<slab-highlight lang="en" match-diacritics query="̇i"
          >İİi</slab-highlight
        >`,
    );

    await expect(page.locator('slab-highlight mark')).toHaveText(['İİ']);

    await expect(page.locator('slab-highlight')).toHaveJSProperty(
      'matchCount',
      1,
    );
  },
);
