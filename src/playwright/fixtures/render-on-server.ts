import { test } from '@playwright/test';
import { serverRenderedPath, viteUrl } from '../constants.js';
import registeringModules from '../registering-modules.js';

export interface Options {
  /** Whether the page imports `server-rendering.js`. */
  keepsInput?: boolean;
}

type RenderOnServer = (
  markup: string,
  options?: Options,
) => Promise<() => Promise<void>>;

/**
 * Loads a page with your markup in it, rendered as a server would render it.
 * None of its components' modules are loaded, so it's what a person sees
 * before a page's JavaScript arrives. Call the function it returns to load
 * them:
 *
 *   const loadComponents = await renderOnServer(
 *     '<slab-checkbox label="Label"></slab-checkbox>',
 *   );
 *
 *   await loadComponents();
 *
 * It takes a string rather than a template because it's rendered in Node.js.
 */
export default test.extend<{
  renderOnServer: RenderOnServer;
}>({
  async renderOnServer({ page }, use) {
    await use(async (markup, { keepsInput = true } = {}) => {
      return test.step('renderOnServer()', async () => {
        const tags = new Set(
          [...markup.matchAll(/<(slab-[a-z-]+)/g)].map(([, tag = '']) => tag),
        );

        const modules = [...tags].map((tag) => {
          const module = registeringModules[tag];

          if (!module) {
            throw new Error(`"${tag}" isn't in \`custom-elements.json\`.`);
          }

          return module;
        });

        const url = new URL(serverRenderedPath, viteUrl);
        url.searchParams.set('html', markup);

        for (const module of modules) {
          url.searchParams.append('module', module);
        }

        const errors: Error[] = [];

        page.on('pageerror', (error) => {
          errors.push(error);
        });

        const response = await page.goto(url.href);

        if (!response?.ok()) {
          throw new Error(await response?.text());
        }

        return async () => {
          for (const module of [
            ...(keepsInput ? ['/src/server-rendering.ts'] : []),
            ...modules,
          ]) {
            await page.addScriptTag({ type: 'module', url: module });
          }

          await page.evaluate(async () => {
            for (const element of document.body.querySelectorAll('*')) {
              if ('updateComplete' in element) {
                await element.updateComplete;
              }
            }

            // Errors thrown from promises are reported in a task of their own.
            await new Promise((resolve) => setTimeout(resolve));
          });

          if (errors[0]) {
            throw errors[0];
          }
        };
      });
    });
  },
});
