/**
 * Creates an element for a component to hold on to from when it's constructed,
 * which happens on a server too. There's no `document` there, so there it's
 * `undefined`, which Lit renders as nothing.
 */
export default function createElement<Name extends keyof HTMLElementTagNameMap>(
  name: Name,
): HTMLElementTagNameMap[Name] {
  return globalThis.document?.createElement(name);
}
