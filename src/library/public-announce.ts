// What `slab-elements/announce.js` exports, apart from the module itself so
// the elements manifest only lists its exports, as it does `strings.js`'s.
import internalAnnounce from './announce.js';

export interface AnnounceOptions {
  /**
   * "high" interrupts what's being read, so keep it for errors. The default
   * is "normal", which waits its turn.
   */
  priority?: 'high' | 'normal';

  /**
   * What the message is about, such as the button that saved. It's read in
   * this element's language, and from inside the modal dialog it's in, where
   * the rest of the page is inert. Without one, the message is read in the
   * page's language, from inside whatever modal dialog has focus.
   */
  source?: Element;
}

// Through shadow roots, since a Dialog's focus is inside its own.
function deepActiveElement(): Element | undefined {
  let root: DocumentOrShadowRoot | null = document;
  let active: Element | undefined;

  while (root?.activeElement) {
    active = root.activeElement;
    root = active.shadowRoot;
  }

  return active;
}

export function announce(
  message: string,
  { priority = 'normal', source }: AnnounceOptions = {},
): void {
  internalAnnounce(message, {
    // From the document without a source, since Safari's VoiceOver drops a
    // message from inside a focused listbox. The focused element only decides
    // which modal dialog, if any, the live regions go in.
    notifier: source ?? document,
    politeness: priority === 'high' ? 'assertive' : 'polite',
    source: source ?? deepActiveElement(),
  });
}
