import { readFile } from 'node:fs/promises';
import { type Plugin } from 'vite';
import { serverRenderedPath } from './constants.js';

// Vite adds its client, a module of a few hundred kilobytes, to every HTML
// page it serves. The client is there for hot module replacement, which is off
// below, and it was fetched and run before every test in every browser. So it's
// taken out of the page `render()` loads. See `index.html` for the one thing
// the client did that the tests relied on.
const withoutViteClient: Plugin = {
  name: 'without-vite-client',
  transformIndexHtml: {
    order: 'post',
    handler(html) {
      return html.replace(
        /\s*<script type="module" src="\/@vite\/client"><\/script>/,
        '',
      );
    },
  },
};

// The page `renderOnServer()` loads: a tag and what's in it, rendered as a
// server would by Lit's server rendering, from the components' source.
//
// Vite runs the components in Node.js here, in its own process rather than the
// tests', because Playwright compiles what a test imports in a way Lit's
// decorators don't work with.
//
// A component is registered once for as long as Vite runs, so restart it after
// changing one.
const withServerRendering: Plugin = {
  name: 'with-server-rendering',
  configureServer(server) {
    server.middlewares.use(serverRenderedPath, (request, response) => {
      const parameters = new URL(request.url ?? '', 'http://localhost')
        .searchParams;

      const renderPage = async () => {
        const { default: renderToString } = (await server.ssrLoadModule(
          '/src/playwright/render-to-string.ts',
        )) as typeof import('./render-to-string.js');

        const body = await renderToString(
          parameters.get('html') ?? '',
          parameters.getAll('module'),
        );

        const page = await readFile(
          new URL('index.html', import.meta.url),
          'utf8',
        );

        return page.replace('<body></body>', () => `<body>${body}</body>`);
      };

      renderPage()
        .then((page) => {
          response.setHeader('content-type', 'text/html; charset=utf-8');
          response.end(page);
        })
        .catch((error: unknown) => {
          response.statusCode = 500;
          response.end(error instanceof Error ? error.stack : String(error));
        });
    });
  },
};

export default {
  plugins: [withoutViteClient, withServerRendering],
  optimizeDeps: {
    // We've been seeing cache misses in CI, causing tests to fail intermittently.
    //
    // The cause isn't clear and would take time to figure out. But it's also not worth
    // spending the time on given that determining the root cause likely wouldn't
    // change the solution.
    //
    // Still, if the issue crops up again despite having configured this option, we'll
    // just have to roll up our sleeves.
    noDiscovery: true,
  },
  server: {
    // Of no benefit in tests and likely to cause problems. We've already run into one:
    //
    // When you change a component while working on a test, Vite will rewrite the
    // component's import specifiers upon serving it, adding a cache busting query
    // parameter to each specifier.
    //
    // The parameter will cause your test to fail when you're testing a component that
    // imports itself, indirectly or otherwise.
    //
    // Option, for example, imports Menu, which imports Option:
    //
    // 1. `render()` will programmatically import Option.
    // 2. The browser will fetch and execute Menu, whose import specifier for Option
    //    will include the cache busting query parameter.
    // 3. Upon executing Menu, the browser will re-execute Option.
    // 4. Option will attempt to add itself to the custom elements registry again but
    //    will already be in it, causing the browser to throw and the test to fail.
    hmr: false,
  },
};
