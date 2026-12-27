// Classes a component makes an instance of as it's constructed, which happens
// on a server too, where they don't exist. Nothing's observed or styled there,
// so an instance that does nothing will do. Lit does the same for
// `HTMLElement`. Everything else a component needs a browser for waits for a
// lifecycle method that only runs in one, such as `connectedCallback()`.
class Inert {
  /* v8 ignore next 3 */
  observe() {
    // There's nothing to observe.
  }
}

const inert: unknown = Inert;

const {
  CSSStyleSheet = inert as typeof globalThis.CSSStyleSheet,
  MutationObserver = inert as typeof globalThis.MutationObserver,
  ResizeObserver = inert as typeof globalThis.ResizeObserver,
} = globalThis;

export { CSSStyleSheet, MutationObserver, ResizeObserver };

// For `assertSlot()`, in `render()`. It checks nothing on a server, where this
// is `undefined`.
// eslint-disable-next-line unicorn/no-unnecessary-global-this
export const AnyElement = globalThis.Element;
