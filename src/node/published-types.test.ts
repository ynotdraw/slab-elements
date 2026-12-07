import { readdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';
import { expect, test } from '../playwright/test.js';

// A consumer that type-checks with `skipLibCheck: false` checks Slab's
// declarations as well as their own code. So every name a `.d.ts` file uses
// has to be declared in it or imported into it. `stripInternal` drops any
// declaration whose comment mentions the internal tag, even in backticks,
// which once left a type out of `table.row.class.d.ts` that a public method
// still named.
//
// It checks the compiled declarations in `./dist`, after `tsc`, the way a
// consumer's compiler sees them.
test(
  'declares every name its published types use',
  { tag: '@miscellaneous' },
  async () => {
    const directory = new URL('../../dist/', import.meta.url);

    const entries = await readdir(directory);

    const files = entries
      .filter((file) => {
        return (
          file.endsWith('.d.ts') &&
          !file.includes('.test.') &&
          !file.includes('.stories.')
        );
      })
      .map((file) => fileURLToPath(new URL(file, directory)));

    // The testing helpers, which are published too, from a folder of their own.
    files.push(fileURLToPath(new URL('testing/playwright.d.ts', directory)));

    expect(files.length).toBeGreaterThan(0);

    const program = ts.createProgram(files, {
      lib: ['lib.es2023.d.ts', 'lib.dom.d.ts', 'lib.dom.iterable.d.ts'],
      module: ts.ModuleKind.NodeNext,
      moduleResolution: ts.ModuleResolutionKind.NodeNext,
      noEmit: true,
      skipLibCheck: false,
      strict: true,
      target: ts.ScriptTarget.ES2022,
      types: [],
    });

    const errors = ts
      .getPreEmitDiagnostics(program)
      .filter((diagnostic) => files.includes(diagnostic.file?.fileName ?? ''))
      .map((diagnostic) => {
        const name = diagnostic.file?.fileName.split('/').at(-1);

        const text = ts.flattenDiagnosticMessageText(
          diagnostic.messageText,
          '\n',
        );

        return `${name}: ${text}`;
      });

    expect(errors).toStrictEqual([]);
  },
);
