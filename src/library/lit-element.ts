import { isServer, LitElement, ReactiveElement } from 'lit';
import type takeOver from './take-over.js';

let keepInput: typeof takeOver | undefined;

/**
 * Has every component keep what a person did to what a server rendered. Only
 * `server-rendering.ts` calls it, so a page that isn't rendered on a server
 * doesn't load the code for it.
 */
export function setTakeOver(callback: typeof takeOver) {
  keepInput = callback;
}

/**
 * Lit's `LitElement`, for a component that may have been rendered on a server.
 * Every component extends it.
 *
 * A server sends a component's shadow root as declarative shadow DOM, so it's
 * there before the component's module is. The component then renders into it
 * from scratch. See `take-over.ts` for why, and for what's kept.
 */
class SlabElement extends LitElement {
  // eslint-disable-next-line slab/no-protected-keyword
  protected override createRenderRoot(): HTMLElement | DocumentFragment {
    if (!this.shadowRoot) {
      return super.createRenderRoot();
    }

    if (keepInput) {
      keepInput(this, this.shadowRoot);
    } else {
      this.shadowRoot.replaceChildren();
    }

    // What Lit's own does, called past it because Lit's hydration, on a page
    // that uses it for other elements, replaces it with one that expects the
    // server's content.
    //
    // eslint-disable-next-line @typescript-eslint/dot-notation
    const root = ReactiveElement.prototype['createRenderRoot'].call(this);
    this.renderOptions.renderBefore ??= root.firstChild;

    return root;
  }
}

// What a component asks its element for as it's constructed and rendered. A
// server renders an element before what's in it, and knows nothing about what
// it's in, so it's as if there were neither.
/* v8 ignore next 17 */
if (isServer) {
  Object.defineProperties(SlabElement.prototype, {
    childNodes: { value: [] },
    children: { value: [] },
    closest: { value: () => null },
    matches: { value: () => false },
    querySelector: { value: () => null },
    querySelectorAll: { value: () => [] },
    renderRoot: {
      value: { querySelector: () => null, querySelectorAll: () => [] },
      writable: true,
    },
    textContent: { value: '', writable: true },
  });
}

export default SlabElement;
