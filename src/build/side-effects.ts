import { readFile, writeFile } from 'node:fs/promises';
import { format, resolveConfig } from 'prettier';
import { basename, elements, root } from './components.js';

/**
 * Writes `sideEffects` in package.json: the modules that register a tag, from
 * the elements manifest, and `server-rendering.js`, so a bundler keeps them when nothing is imported from
 * them.
 *
 * Each is named rather than matched by a glob such as `./dist/*.js`, which
 * would match the class modules too. A class module only defines a class, so
 * a bundler should be free to drop it when the class goes unused. A negated
 * glob doesn't leave them out: with `["./dist/*.js", "!./dist/*.class.js"]`,
 * Rollup, webpack and esbuild all still keep an unused class module.
 */

const file = new URL('package.json', root);

const json = JSON.parse(await readFile(file, 'utf8')) as Record<
  string,
  unknown
>;

json.sideEffects = [
  ...[...elements.values()].map(({ path }) => `./dist/${basename(path)}.js`),
  // It registers no tag, but it's imported only for what it does.
  './dist/server-rendering.js',
].toSorted();

await writeFile(
  file,
  await format(JSON.stringify(json, undefined, 2), {
    ...(await resolveConfig(file)),
    filepath: file.pathname,
  }),
);
