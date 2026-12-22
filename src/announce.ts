// Has screenreaders read a message that no element on the page shows, such as
// "Saved" after an autosave or how many results a search found. It's what
// Slab's own elements announce with:
//
//   import { announce } from 'slab-elements/announce.js';
//
//   announce('Saved');
//   announce('Could not save', { priority: 'high' });
//
// It calls `ariaNotify()` where the browser has it, and uses live regions
// where it doesn't. Its options are `ariaNotify()`'s, plus `source`.
export { announce, type AnnounceOptions } from './library/public-announce.js';
