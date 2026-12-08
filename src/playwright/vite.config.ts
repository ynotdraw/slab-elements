import { readFileSync } from 'node:fs';
import path from 'node:path';
import { type Plugin } from 'vite';

// Vite adds its client, a module of a few hundred kilobytes, to every HTML
// page it serves. The client is there for hot module replacement, which is off
// below, and it was fetched and run before every test in every browser. So the
// page `render()` loads is served as it's written, without the client.
const withoutViteClient: Plugin = {
  name: 'without-vite-client',
  configureServer(server) {
    const html = readFileSync(
      path.join(import.meta.dirname, 'index.html'),
      'utf8',
    );

    server.middlewares.use((request, response, next) => {
      const { pathname } = new URL(request.url ?? '/', 'http://localhost');

      if (pathname === '/src/playwright/index.html') {
        response.setHeader('Content-Type', 'text/html');
        response.end(html);
      } else {
        next();
      }
    });
  },
};

export default {
  plugins: [withoutViteClient],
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
