---
'slab-elements': minor
---

Slab ships testers for Playwright, at `slab-elements/testing/playwright.js`, that drive the elements that take several steps the way a user would: pick an Option from a Select, Combobox or Listbox, click a Menu Item through submenus, pick a day or a range from a Calendar or a date picker, and expand and select Tree Items. Each clicks by default, and uses only the keyboard with `{ interaction: 'keyboard' }`.

```ts
import { SelectTester } from 'slab-elements/testing/playwright.js';

const fruit = new SelectTester(page.locator('slab-select'));

await fruit.selectOption('Banana');
```

Nothing in Slab imports them, so they never reach an app's bundle, and `@playwright/test` is an optional peer dependency, so installing Slab doesn't install Playwright. See [Test with Playwright](https://slab-elements.dev/testing/).
