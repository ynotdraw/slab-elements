const selector = [
  'a[href]',
  'area[href]',
  'audio[controls]',
  'button',
  'iframe',
  'input:not([type="hidden"])',
  'select',
  'summary',
  'textarea',
  'video[controls]',
  '[contenteditable]:not([contenteditable="false"])',
  '[tabindex]',
].join(', ');

/**
 * Whether `element` is a custom element that sends focus into its shadow root
 * or to its children itself, with a `focus()` of its own, as Select and Radio
 * Group do. Unlike one that delegates focus, a `tabindex` of 0 would make a Tab
 * stop of the element as well as of what's in it.
 */
export function movesOwnFocus(element: HTMLElement): boolean {
  return (
    element.shadowRoot !== null &&
    !element.shadowRoot.delegatesFocus &&
    element.focus !== HTMLElement.prototype.focus
  );
}

/**
 * Every element in `root` that can take focus, disabled or not. A custom
 * element that sends focus to its shadow root, such as Checkbox, counts once
 * it's defined. One that moves focus between its children, such as Radio
 * Group, counts in place of them. But one whose children are each reached on
 * their own, such as Checkbox Group, doesn't.
 */
export default function (root: HTMLElement | ShadowRoot): HTMLElement[] {
  const elements = [...root.querySelectorAll('*')].filter(
    (element) => element instanceof HTMLElement,
  );

  const isDelegating = (element: HTMLElement) =>
    element.shadowRoot?.delegatesFocus === true;

  const groups = elements.filter(
    (element) =>
      movesOwnFocus(element) &&
      [...element.querySelectorAll<HTMLElement>('*')].every(
        (child) =>
          !(
            isDelegating(child) ||
            (child.matches(selector) && !child.matches('[tabindex]'))
          ),
      ),
  );

  return elements.filter(
    (element) =>
      groups.includes(element) ||
      ((element.matches(selector) || isDelegating(element)) &&
        !movesOwnFocus(element) &&
        groups.every((group) => !group.contains(element))),
  );
}
