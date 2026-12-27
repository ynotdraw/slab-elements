import { pages } from './build/components.js';
import { expect, test, type Page } from './playwright/test.js';

// Every element on the page with its attributes and text, through shadow
// roots, as text a failure can show the difference in.
function readPage(page: Page) {
  return page.evaluate(async () => {
    for (const element of document.body.querySelectorAll('*')) {
      if ('updateComplete' in element) {
        await element.updateComplete;
      }
    }

    // An image is another size once it's loaded or failed to, which changes what
    // a component that measures its content renders, such as Marquee's copies.
    await Promise.allSettled(
      [...document.images].map(async (image) => image.decode()),
    );

    // Two frames, for what a component does once it's rendered or a
    // `ResizeObserver` has told it of a new size.
    await new Promise((resolve) => {
      requestAnimationFrame(() => {
        requestAnimationFrame(resolve);
      });
    });

    const read = (node: Node, indent: string): string => {
      if (node instanceof Text) {
        const text = node.data.replaceAll(/\s+/g, ' ').trim();

        return text && `${indent}${text}\n`;
      }

      const children = [...node.childNodes]
        .map((child) => read(child, `${indent}  `))
        .join('');

      if (node instanceof ShadowRoot) {
        return `${indent}#shadow-root with ${node.adoptedStyleSheets.length} style sheets\n${children}`;
      }

      if (!(node instanceof Element)) {
        return '';
      }

      const attributes = [...node.attributes]
        .map(({ name, value }) => ` ${name}="${value}"`)
        .toSorted()
        .join('');

      const state =
        node instanceof HTMLInputElement
          ? ` with ${node.checked ? 'checked ' : ''}value "${node.value}"`
          : '';

      // What a slot shows, which `slotAssignment` decides too.
      const slotted =
        node instanceof HTMLSlotElement
          ? ` showing ${node.assignedElements().length} elements`
          : '';

      const shadowRoot = node.shadowRoot
        ? read(node.shadowRoot, `${indent}  `)
        : '';

      return `${indent}<${node.localName}${attributes}>${state}${slotted}\n${shadowRoot}${children}`;
    };

    // Generated IDs are random.
    return (
      read(document.body, '')
        .replaceAll(/\b[a-z\d]{18,}\b/g, 'id')
        // Lightbox names its slots only when a server rendered it.
        .replaceAll(/ (?:name|slot)="slab-slide-\d+"/g, '')
    );
  });
}

// Each component's usage from its docs page, so a new component is tested as
// soon as it's documented.
for (const { id, title, usage } of await pages()) {
  test(
    `${title} is the same after a server renders it as when a browser does`,
    { tag: '@miscellaneous' },
    async ({ page, renderOnServer }) => {
      const markup = usage.replaceAll(/<script[\s\S]*?<\/script>/g, '');
      const loadComponents = await renderOnServer(markup);

      expect(
        await page.evaluate(() => {
          return [...document.body.querySelectorAll('*')]
            .filter(({ localName }) => localName.startsWith('slab-'))
            .every(({ shadowRoot }) => shadowRoot);
        }),
        `Every element in ${id}.md's usage has a server-rendered shadow root`,
      ).toBe(true);

      await loadComponents();

      const renderedOnServer = await readPage(page);

      await page.evaluate((markup) => {
        document.body.innerHTML = markup;
      }, markup);

      expect(renderedOnServer).toBe(await readPage(page));
    },
  );
}
