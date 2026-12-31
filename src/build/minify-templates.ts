import { readFile, writeFile } from 'node:fs/promises';
import { globby } from 'globby';
import minifyTemplates from './library/minify-templates.js';

/**
 * Takes the comments and indentation out of the `html` and `css` templates
 * compiled into `./dist`. They're strings, so consumers' bundlers leave them as
 * they are, and what they hold is documentation: the elements manifest
 * analyzer reads it from `./src`.
 */
const paths = await globby(['./dist/*.js', './dist/library/*.js'], {
  ignore: ['./dist/*.stories.js', './dist/**/*.test.*'],
});

await Promise.all(
  paths.map(async (path) => {
    const source = await readFile(path, 'utf8');
    const minified = minifyTemplates(source, path);

    if (minified !== source) {
      await writeFile(path, minified);
    }
  }),
);
