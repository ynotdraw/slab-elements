// For a page whose elements are rendered on a server. It keeps what someone
// typed, checked or opened before an element's module loaded, with their
// focus. Import it before any element:
//
//   import 'slab-elements/server-rendering.js';
//   import 'slab-elements/text-field.js';
//
// Without it an element still renders in place of what the server sent, but as
// if nobody had touched it.
import { setTakeOver } from './library/lit-element.js';
import takeOver from './library/take-over.js';

setTakeOver(takeOver);

// An element that's already running when the parser gets to what a server sent
// for its shadow root, as on a page that's streamed, has a shadow root of its
// own by then. So the browser leaves the server's in it as a child, where it'd
// be counted as one of a component's slides or steps.
// There is no `document` on a server.
/* v8 ignore next */
if (globalThis.document?.readyState === 'loading') {
  const removeTemplates = (mutations: MutationRecord[]) => {
    for (const { addedNodes } of mutations) {
      for (const node of addedNodes) {
        if (
          node instanceof HTMLTemplateElement &&
          node.hasAttribute('shadowrootmode') &&
          node.parentElement?.shadowRoot
        ) {
          node.remove();
        }
      }
    }
  };

  const observer = new MutationObserver(removeTemplates);

  observer.observe(document, { childList: true, subtree: true });

  document.addEventListener('DOMContentLoaded', () => {
    // Disconnecting drops what it hasn't been told about yet.
    removeTemplates(observer.takeRecords());
    observer.disconnect();
  });
}
