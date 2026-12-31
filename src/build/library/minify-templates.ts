import ts from 'typescript';

// Stands for an expression while a template's text is looked at as a whole. It
// can't be in a template already, and isn't whitespace.
const EXPRESSION = '\u{E000}';

// A comment, a quoted string, or a run of whitespace. A string is matched so
// that what looks like either of the others inside it is left alone.
const css = /\/\*[\s\S]*?\*\/|"[^"]*"|'[^']*'|[\t\n\f\r ]+/g;

// The same, with a whole tag in place of a string, so quotes in text aren't
// taken for an attribute's.
const html =
  /<!--[\s\S]*?-->|<\/?[a-z](?:"[^"]*"|'[^']*'|[^"'>])*>|[\t\n\f\r ]+/gi;

const tag = /"[^"]*"|'[^']*'|[\t\n\f\r ]+/g;

// One space rather than none. Whitespace between inline elements, and at
// either end of an element's text, is a space on the page however long it is.
const space = (match: string) => (/^[\t\n\f\r ]/.test(match) ? ' ' : match);

function withoutComments(text: string, pattern: RegExp, open: string) {
  return text.replaceAll(pattern, (match) => {
    if (!match.startsWith(open)) {
      return match;
    }

    // Lit counts the expressions, so one can't go missing.
    if (match.includes(EXPRESSION)) {
      throw new Error(`Expected no expression in a comment: ${match}`);
    }

    return '';
  });
}

function minifyCss(text: string) {
  return withoutComments(text, css, '/*').replaceAll(css, space);
}

function minifyHtml(text: string) {
  return withoutComments(text, html, '<!--').replaceAll(html, (match) => {
    return match.startsWith('<') ? match.replaceAll(tag, space) : space(match);
  });
}

/**
 * Minifies the text of a module's `html` and `css` templates, and leaves the
 * rest of the module as it is.
 */
export default function minifyTemplates(source: string, path: string): string {
  const file = ts.createSourceFile(path, source, ts.ScriptTarget.Latest, true);
  const edits: { end: number; start: number; text: string }[] = [];

  const visit = (node: ts.Node) => {
    ts.forEachChild(node, visit);

    if (!ts.isTaggedTemplateExpression(node) || !ts.isIdentifier(node.tag)) {
      return;
    }

    const name = node.tag.text;

    if (name !== 'html' && name !== 'css') {
      return;
    }

    // Each part's text, without the backtick, brace or `${` at either end.
    const parts = ts.isNoSubstitutionTemplateLiteral(node.template)
      ? [node.template]
      : [
          node.template.head,
          ...node.template.templateSpans.map(({ literal }) => literal),
        ];

    const ranges = parts.map((part) => ({
      end:
        part.end -
        (ts.isTemplateHead(part) || ts.isTemplateMiddle(part) ? 2 : 1),
      start: part.getStart(file) + 1,
    }));

    const text = ranges
      .map(({ end, start }) => source.slice(start, end))
      .join(EXPRESSION);

    const minified = (name === 'html' ? minifyHtml : minifyCss)(text).split(
      EXPRESSION,
    );

    for (const [index, range] of ranges.entries()) {
      edits.push({ ...range, text: minified[index] ?? '' });
    }
  };

  visit(file);

  // From the end, so an edit doesn't move the ones still to make. A template
  // in another's expression is between that one's parts, so none overlap.
  let result = source;

  for (const { end, start, text } of edits.toSorted(
    (a, b) => b.start - a.start,
  )) {
    result = result.slice(0, start) + text + result.slice(end);
  }

  return result;
}
