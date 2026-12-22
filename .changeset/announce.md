---
'slab-elements': minor
---

Adds `announce()`, from `slab-elements/announce.js`, to have screenreaders read a message that nothing on the page shows, such as "Saved" after an autosave or how many results a search found. It's what Slab's own elements announce with. It calls the browser's `ariaNotify()` where there is one, and uses live regions where there isn't, so you don't need one of your own.

Its options are `ariaNotify()`'s: `priority: 'high'` interrupts what's being read, so keep it for errors. Pass the element a message is about as `source`, and it's read in that element's language. Inside an open modal dialog, where the rest of the page is inert, the message is read from the dialog, with or without a `source`.

```js
import { announce } from 'slab-elements/announce.js';

announce('Saved');
announce('Could not save', { priority: 'high' });
```
