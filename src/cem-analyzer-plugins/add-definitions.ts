import path from 'node:path';
import {
  type Module,
  type Package,
} from 'custom-elements-manifest' with { type: 'json' };
import {
  isCallExpression,
  isIdentifier,
  isImportDeclaration,
  isStringLiteral,
  type Node,
} from 'typescript';

/**
 * Finds each component's tag in its registering module.
 *
 * A component's class is in `<name>.class.ts`, and `<name>.ts` registers it
 * with `customElement('slab-<name>')(Class)`. The analyzer only knows Lit's
 * `@customElement` decorator and `customElements.define()`, so this gives the
 * registering module the definition the analyzer would have made for it, and
 * the class its tag.
 *
 * The class is found by the module it's imported from rather than by its name
 * alone, as the analyzer's own linking does, because class names aren't
 * unique.
 */
export default () => {
  const definitions: {
    module: string;
    name: string;
    registeredIn: string;
    tag: string;
  }[] = [];

  return {
    name: 'add-definitions',
    analyzePhase({ moduleDoc, node }: { moduleDoc: Module; node: Node }) {
      if (
        !isCallExpression(node) ||
        !isCallExpression(node.expression) ||
        !isIdentifier(node.expression.expression) ||
        node.expression.expression.text !== 'customElement'
      ) {
        return;
      }

      const [tag] = node.expression.arguments;
      const [klass] = node.arguments;

      if (!tag || !isStringLiteral(tag) || !klass || !isIdentifier(klass)) {
        return;
      }

      const specifier = node
        .getSourceFile()
        .statements.filter((statement) => isImportDeclaration(statement))
        .find((statement) => {
          return statement.importClause?.name?.text === klass.text;
        })?.moduleSpecifier;

      if (!specifier || !isStringLiteral(specifier)) {
        return;
      }

      const module = path
        .join(path.dirname(moduleDoc.path), specifier.text)
        .replace(/\.js$/, '.ts');

      definitions.push({
        module,
        name: klass.text,
        registeredIn: moduleDoc.path,
        tag: tag.text,
      });

      moduleDoc.exports = [
        ...(moduleDoc.exports ?? []),
        {
          kind: 'custom-element-definition',
          name: tag.text,
          declaration: { module, name: klass.text },
        },
      ];
    },
    packageLinkPhase({
      customElementsManifest,
    }: {
      customElementsManifest: Package;
    }) {
      for (const definition of definitions) {
        const declaration = customElementsManifest.modules
          .find(({ path }) => path === definition.module)
          ?.declarations?.find(({ name }) => name === definition.name);

        if (declaration?.kind === 'class') {
          Object.assign(declaration, {
            customElement: true,
            tagName: definition.tag,
          });
        }

        // The registering module's `export { default } from './x.class.js'`
        // would otherwise point at a declaration named "default" in a module
        // the manifest doesn't have by that path.
        const registering = customElementsManifest.modules.find(
          ({ path }) => path === definition.registeredIn,
        );

        for (const exported of registering?.exports ?? []) {
          if (exported.kind === 'js' && exported.name === 'default') {
            exported.declaration = {
              module: definition.module,
              name: definition.name,
            };
          }
        }
      }
    },
  };
};
