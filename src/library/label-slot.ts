import { type ReactiveControllerHost } from 'lit';
import { MutationObserver } from './browser-classes.js';

/**
 * Whether what's in a component's `label` slot says something to a
 * screenreader. An icon on its own doesn't, and the button it's in would have
 * no name, so the component renders its `label` for screenreaders beside it.
 *
 * Listen for "slotchange" on the slot with `onSlotChange`.
 */
export default class LabelSlotController {
  /** Something's slotted, and none of it is read. */
  isUnnamed = false;

  onSlotChange = (event: Event) => {
    // One slotted into this one, by a component around this one, bubbles here
    // too, so the slot is the listener's rather than the event's.
    this.#slot = event.currentTarget as HTMLSlotElement;
    this.#observer.disconnect();

    for (const element of this.#slot.assignedElements({ flatten: true })) {
      this.#observer.observe(element, {
        attributeFilter: ['alt', 'aria-hidden', 'aria-label', 'hidden'],
        characterData: true,
        childList: true,
        subtree: true,
      });
    }

    this.#update();
  };

  constructor(host: ReactiveControllerHost) {
    this.#host = host;
  }

  #host: ReactiveControllerHost;

  // For content that changes where it is, such as a "Copied" that replaces an
  // icon.
  #observer = new MutationObserver(() => {
    this.#update();
  });

  #slot?: HTMLSlotElement;

  #update() {
    const isUnnamed =
      this.#slot !== undefined &&
      this.#slot.assignedNodes().length > 0 &&
      this.#slot
        .assignedElements({ flatten: true })
        .every((element) => !isRead(element));

    if (isUnnamed !== this.isUnnamed) {
      this.isUnnamed = isUnnamed;
      this.#host.requestUpdate();
    }
  }
}

// Whether a screenreader has anything to read of it: text, alternative text or
// a label of its own. Whether it's rendered isn't asked, since what's around
// it may only be hidden for now, as in a closed dialog.
function isRead(node: Node): boolean {
  if (node instanceof Text) {
    return node.data.trim() !== '';
  }

  if (
    !(node instanceof Element) ||
    node.matches('[aria-hidden="true"], [hidden], script, style')
  ) {
    return false;
  }

  if (node.getAttribute('aria-label') || node.getAttribute('alt')) {
    return true;
  }

  // A custom element's text may be in its shadow root, as Format Date's is.
  return [...(node.shadowRoot?.childNodes ?? []), ...node.childNodes].some(
    (child) => isRead(child),
  );
}
