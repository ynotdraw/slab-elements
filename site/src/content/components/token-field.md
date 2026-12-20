---
title: Token Field
group: Form
element: '<textarea>'
tags: [slab-token-field]
summary: 'A textarea whose text holds tokens, such as @mentions and /commands, picked from a list that opens as you type a trigger.'
example: |
  <slab-styled-token-field label="Note to the crew" triggers="@/" placeholder="Type @ to mention someone, or / for a template">
    <slab-styled-option value="marisol">Marisol Peña</slab-styled-option>
    <slab-styled-option value="jose">José Martínez</slab-styled-option>
    <slab-styled-option value="dana">Dana Okafor</slab-styled-option>
    <slab-styled-option value="sam">Sam Whitman</slab-styled-option>
    <span slot="description">Mentioned crew get a text the morning of the pour.</span>
  </slab-styled-token-field>
usage: |
  <slab-token-field label="Message" name="message" token-name="mentions">
    <slab-option value="u1">Ann Lee</slab-option>
    <slab-option value="u2">Bo Chen</slab-option>
  </slab-token-field>
---

Type `@` at the start of a word and a listbox of its Options opens under what you type, filtered as you go. Enter, Tab or a click puts the Option in the text as a token, `@` and its text, followed by a space. Set `triggers` to start a search with other characters, such as `triggers="@/"` for mentions and commands. The `@` in an email address doesn't start one, since it isn't at the start of a word.

A token is whole. Backspace at its end and Delete at its start remove all of it, the arrow keys step over it, and a caret that lands inside it moves to its edge. Undo and redo bring a removed token back as a token. Its Options are the same ones [Combobox](../combobox/) uses.

It's a real `<textarea>`, so typing, selection, undo, spellcheck and input methods work as they do in one, and screenreaders read a token as its text. `value` is that text, tokens and all, and it's what's submitted under `name`. `tokens` lists each token's `text`, where it `start`s in `value`, and the Option's `value` it stands for. With `token-name`, each token's value is also submitted under that name as its own entry, as a `<select multiple>` submits its values:

```html
<form>
  <slab-token-field label="Message" name="message" token-name="mentions">
    <slab-option value="u1">Ann Lee</slab-option>
  </slab-token-field>
</form>

<!-- "Thanks @Ann Lee!" submits message=Thanks @Ann Lee! and mentions=u1 -->
```

To show a saved message again, set `value` and then `tokens`. A token is kept only where its text is in `value` at its `start`, and setting `value` later keeps only the tokens whose text is still there. `insertToken()` adds a token at the caret from somewhere else, such as a toolbar button.

## Styling tokens

The tokens are drawn on a copy of the text behind the textarea, so a token's style can only change what's behind its text: a `background-color`, a `border-radius`, a `box-shadow` or a `text-decoration`. Anything that would move the text, such as padding or a bolder weight, would move it out of line with the textarea's. Use a box shadow for room around a token instead of padding. The field's border and padding go on `::part(field)`, which grows with the text. Give it a `max-block-size` to scroll instead.

```css
slab-token-field::part(field) {
  border: 1px solid gray;
  max-block-size: 12rem;
  overflow-y: auto;
  padding: 0.5rem;
}

slab-token-field::part(token) {
  background-color: lavender;
  border-radius: 4px;
  box-shadow: 0 0 0 2px lavender;
}
```

`::part(query)` is what's being typed after a trigger while the listbox is open, which the listbox is anchored to.

## Searching as the user types

To search for Options somewhere else, such as on a server, listen for "search". Token Field dispatches it each time what's typed after a trigger changes. `query` is what's typed, and `trigger` is which trigger started it, so one Token Field can search for people after `@` and commands after `/`. Set `filter` to one that matches every Option, so it shows the Options you load instead of filtering them again, and set `busy` while you load. A user types faster than a server answers, so check that `query` is still what you searched for before you use an answer.

<slab-tabs class="frameworks-tabs" label="Framework">
<slab-tabs-tab panel="React">React</slab-tabs-tab>
<slab-tabs-tab panel="Lit">Lit</slab-tabs-tab>
<slab-tabs-tab panel="Vue">Vue</slab-tabs-tab>
<slab-tabs-tab panel="Svelte">Svelte</slab-tabs-tab>
<slab-tabs-tab panel="Ember">Ember</slab-tabs-tab>
<slab-tabs-tab panel="HTML">HTML</slab-tabs-tab>

<slab-tabs-panel name="React">

```jsx
import { useState } from 'react';

// Every Option matches, since they're already the results.
const everyOption = () => true;

export function Message() {
  const [busy, setBusy] = useState(false);
  const [results, setResults] = useState([]);

  async function onSearch(event) {
    const field = event.target;
    const { query, trigger } = field;

    setBusy(true);
    const found = await (trigger === '@'
      ? fetchPeople({ query })
      : fetchCommands({ query }));

    // Typed over by now.
    if (field.query !== query) {
      return;
    }

    setResults(found);
    setBusy(false);
  }

  return (
    <slab-token-field
      busy={busy}
      filter={everyOption}
      label="Message"
      onsearch={onSearch}
      triggers="@/"
    >
      {results.map(({ id, name }) => (
        <slab-option key={id} value={id}>
          {name}
        </slab-option>
      ))}
      <span slot="loading">Searching…</span>
    </slab-token-field>
  );
}
```

</slab-tabs-panel>

<slab-tabs-panel name="Lit">

```ts
@state()
private busy = false;

@state()
private results: { id: string; name: string }[] = [];

async #onSearch(event: Event) {
  const field = event.target as HTMLElementTagNameMap['slab-token-field'];
  const { query, trigger } = field;

  this.busy = true;
  const results = await (trigger === '@'
    ? fetchPeople({ query })
    : fetchCommands({ query }));

  // Typed over by now.
  if (field.query !== query) {
    return;
  }

  this.results = results;
  this.busy = false;
}

render() {
  return html`
    <slab-token-field
      label="Message"
      triggers="@/"
      .busy=${this.busy}
      .filter=${() => true}
      @search=${this.#onSearch}
    >
      ${this.results.map(
        ({ id, name }) => html`<slab-option value=${id}>${name}</slab-option>`,
      )}
      <span slot="loading">Searching…</span>
    </slab-token-field>
  `;
}
```

</slab-tabs-panel>

<slab-tabs-panel name="Vue">

```vue
<script setup>
import { ref } from 'vue';

const busy = ref(false);
const results = ref([]);

// Every Option matches, since they're already the results.
const everyOption = () => true;

async function onSearch(event) {
  const field = event.target;
  const { query, trigger } = field;

  busy.value = true;
  const found = await (trigger === '@'
    ? fetchPeople({ query })
    : fetchCommands({ query }));

  // Typed over by now.
  if (field.query !== query) {
    return;
  }

  results.value = found;
  busy.value = false;
}
</script>

<template>
  <slab-token-field
    label="Message"
    triggers="@/"
    :busy="busy"
    :filter="everyOption"
    @search="onSearch"
  >
    <slab-option v-for="{ id, name } in results" :key="id" :value="id">
      {{ name }}
    </slab-option>
    <span slot="loading">Searching…</span>
  </slab-token-field>
</template>
```

</slab-tabs-panel>

<slab-tabs-panel name="Svelte">

```svelte
<script>
  let busy = $state(false);
  let results = $state([]);

  async function onsearch(event) {
    const field = event.target;
    const { query, trigger } = field;

    busy = true;
    const found = await (trigger === '@'
      ? fetchPeople({ query })
      : fetchCommands({ query }));

    // Typed over by now.
    if (field.query !== query) {
      return;
    }

    results = found;
    busy = false;
  }
</script>

<slab-token-field
  label="Message"
  triggers="@/"
  {busy}
  filter={() => true}
  {onsearch}
>
  {#each results as { id, name } (id)}
    <slab-option value={id}>{name}</slab-option>
  {/each}
  <span slot="loading">Searching…</span>
</slab-token-field>
```

</slab-tabs-panel>

<slab-tabs-panel name="Ember">

```gjs
import Component from '@glimmer/component';
import { tracked } from '@glimmer/tracking';
import { on } from '@ember/modifier';

export class Message extends Component {
  @tracked busy = false;
  @tracked results = [];

  // Every Option matches, since they're already the results.
  everyOption = () => true;

  onSearch = async (event) => {
    const field = event.target;
    const { query, trigger } = field;

    this.busy = true;
    const results = await (trigger === '@'
      ? fetchPeople({ query })
      : fetchCommands({ query }));

    // Typed over by now.
    if (field.query !== query) {
      return;
    }

    this.results = results;
    this.busy = false;
  };

  <template>
    <slab-token-field
      label="Message"
      triggers="@/"
      busy={{this.busy}}
      filter={{this.everyOption}}
      {{on "search" this.onSearch}}
    >
      {{#each this.results as |result|}}
        <slab-option value={{result.id}}>{{result.name}}</slab-option>
      {{/each}}
      <span slot="loading">Searching…</span>
    </slab-token-field>
  </template>
}
```

</slab-tabs-panel>

<slab-tabs-panel name="HTML">

```html
<slab-token-field label="Message" triggers="@/">
  <span slot="loading">Searching…</span>
</slab-token-field>

<script type="module">
  const field = document.querySelector('slab-token-field');

  field.filter = () => true;

  field.addEventListener('search', async () => {
    const { query, trigger } = field;

    field.busy = true;
    const results = await (trigger === '@'
      ? fetchPeople({ query })
      : fetchCommands({ query }));

    // Typed over by now.
    if (field.query !== query) {
      return;
    }

    field.replaceChildren(
      ...results.map(({ id, name }) => {
        const option = document.createElement('slab-option');
        option.value = id;
        option.textContent = name;
        return option;
      }),
      field.querySelector('[slot="loading"]'),
    );

    field.busy = false;
  });
</script>
```

</slab-tabs-panel>

</slab-tabs>

Without a server, `filter` is given the trigger too, so Options can be split between triggers with an attribute of your own, such as `data-trigger`.

## Keyboard

While the listbox is open:

| Key        | What it does                                                             |
| ---------- | ------------------------------------------------------------------------ |
| Up, Down   | Move the active Option, stopping at each end and skipping disabled ones. |
| Enter, Tab | Put the active Option in the text as a token.                            |
| Escape     | Closes the listbox and leaves what was typed as text.                    |
| Space      | Ends the search, since a query is one word, and closes the listbox.      |

Otherwise, every key is the textarea's, and these are added around tokens:

| Key         | What it does                                                                                             |
| ----------- | -------------------------------------------------------------------------------------------------------- |
| Backspace   | At the end of a token, removes all of it.                                                                |
| Delete      | At the start of a token, removes all of it.                                                              |
| Left, Right | Step over a token. With Shift, grow or shrink the selection over it. In a right-to-left page, they swap. |
