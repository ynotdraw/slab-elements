import { isServer, noChange, nothing } from 'lit';

/**
 * An attribute only a server renders, for what the browser is told some other
 * way, such as an input's value, which a component sets once it's rendered so
 * as not to overwrite what's being typed. A browser gets no attribute.
 *
 * It's typed as returning its value because Lit Analyzer checks a binding's type
 * against its attribute's, and doesn't know Lit's symbols.
 */
export function onServer<Value>(value: Value): Value {
  /* v8 ignore next */
  return isServer ? value : (nothing as Value);
}

/**
 * A boolean property of a native element, such as an input's `checked`. Lit's
 * server rendering writes a property out as an attribute, and writes `false`
 * as `checked="false"`, which is checked. So a server leaves out one that's
 * `false`. With `live()`, it goes inside.
 */
export function booleanProperty(value: boolean): boolean {
  /* v8 ignore next */
  return isServer && !value ? (noChange as unknown as boolean) : value;
}
