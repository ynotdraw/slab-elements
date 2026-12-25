// What a screenreader reads of an element, near enough to announce it: its
// text and its images' alternative text, without what's hidden.
export default function spokenText(element: Element): string {
  return textOf(element).replaceAll(/\s+/g, ' ').trim();
}

function textOf(node: Node): string {
  if (node instanceof Text) {
    return node.data;
  }

  if (
    !(node instanceof Element) ||
    node.ariaHidden === 'true' ||
    !node.checkVisibility()
  ) {
    return '';
  }

  if (node instanceof HTMLImageElement) {
    return node.alt;
  }

  // Such as an SVG, which is named rather than read.
  if (node.role === 'img') {
    return node.ariaLabel ?? '';
  }

  // Apart, so a heading and the paragraph after it don't run together.
  return [...node.childNodes].map((child) => textOf(child)).join(' ');
}
