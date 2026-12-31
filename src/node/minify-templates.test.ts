import { readFile } from 'node:fs/promises';
import { globby } from 'globby';
import minifyTemplates from '../build/library/minify-templates.js';
import { expect, test } from '../playwright/test.js';

const count = (text: string) => text.split('${').length;

const minify = (source: string) => minifyTemplates(source, 'module.js');

test(
  'takes comments out and leaves one space for each run of whitespace',
  { tag: '@miscellaneous' },
  () => {
    expect(
      minify(
        'html`<p part="a"\n    title="b  c">\n  <!-- A note, isn\'t it -->\n  don\'t  ${x}\n</p>`',
      ),
    ).toBe('html`<p part="a" title="b  c"> don\'t ${x} </p>`');

    expect(
      minify(
        'css`\n  /* A note, isn\'t it */\n  a::before {\n    content: "/*  b  */";\n  }\n`',
      ),
    ).toBe('css` a::before { content: "/*  b  */"; } `');
  },
);

test(
  'minifies a template in the expression of another',
  { tag: '@miscellaneous' },
  () => {
    expect(
      minify(
        'html`<p>\n  ${y ? html`<b>\n  <!-- c -->\n  ${z}</b>` : ""}\n</p>`',
      ),
    ).toBe('html`<p> ${y ? html`<b> ${z}</b>` : ""} </p>`');
  },
);

test(
  'leaves everything other than `html` and `css` templates as it is',
  { tag: '@miscellaneous' },
  () => {
    const source =
      '// a   b\nconst x = `<!-- c -->   d`;\nother`<!-- e -->  f`;';

    expect(minify(source)).toBe(source);
  },
);

test(
  'throws when a comment has an expression, which Lit would miscount',
  { tag: '@miscellaneous' },
  () => {
    expect(() => minify('html`<!-- ${x} -->`')).toThrow('no expression');
  },
);

test(
  "keeps every component's expressions",
  { tag: '@miscellaneous' },
  async () => {
    const paths = await globby(['./src/*.class.ts', './src/*.styles.ts']);

    for (const path of paths) {
      const source = await readFile(path, 'utf8');

      expect(count(minifyTemplates(source, path)), path).toBe(count(source));
    }
  },
);
