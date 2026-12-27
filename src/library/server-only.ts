import { isServer, noChange, nothing } from 'lit';

/**
 * An attribute only a server renders, for what the browser is told some other
 * way, such as an input's value, which a component sets once it's rendered so
 * as not to overwrite what's being typed. A browser gets no attribute.
 *
 * Both of these are typed as returning their value because Lit Analyzer checks
 * a binding's type against its attribute's, and doesn't know Lit's symbols.
 */
export function onServer<Value>(value: Value): Value {
  /* v8 ignore next */
  return isServer ? value : (nothing as Value);
}

/**
 * A property only a browser is given. Lit's server rendering writes a property
 * out as an attribute, and writes `false` as `checked="false"`, which is
 * checked. Pair it with a boolean attribute that's `onServer()`.
 */
export function inBrowser<Value>(value: Value): Value {
  /* v8 ignore next */
  return isServer ? (noChange as Value) : value;
}
