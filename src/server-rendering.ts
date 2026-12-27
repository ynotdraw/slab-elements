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
