import { render } from '@lit-labs/ssr';
import { collectResult } from '@lit-labs/ssr/lib/render-result.js';
import { html, unsafeStatic } from 'lit/static-html.js';

/**
 * Renders markup as a server would, once the modules that register its
 * elements are loaded. Run by Vite, in Node.js. See `vite.config.ts`.
 */
export default async function renderToString(
  markup: string,
  modules: string[],
): Promise<string> {
  for (const module of modules) {
    await import(/* @vite-ignore */ module);
  }

  return collectResult(render(html`${unsafeStatic(markup)}`));
}
