---
title: Highlight
group: Data
element: '<mark>'
tags: [slab-highlight]
summary: "Text with each match of a query marked, the way a browser's find bar marks it, such as what's typed into a search in each of its results."
example: |
  <div class="stack">
    <search>
      <slab-styled-search-field label="Search the crew" placeholder="Try “mason” or “jose”" data-highlight="crew" value="ma"></slab-styled-search-field>
    </search>
    <ul id="crew">
      <li><slab-styled-highlight query="ma">Marisol Peña, cement mason</slab-styled-highlight></li>
      <li><slab-styled-highlight query="ma">José Martínez, finisher</slab-styled-highlight></li>
      <li><slab-styled-highlight query="ma">Dana Okafor, pump operator</slab-styled-highlight></li>
      <li><slab-styled-highlight query="ma">Sam Whitman, form setter</slab-styled-highlight></li>
    </ul>
  </div>
usage: |
  <slab-highlight query="slab">Slab on grade, poured as one slab</slab-highlight>
---

Put the text inside it and set `query`, and each match is put in a native [`<mark>`](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/mark). `matchCount` says how many there are. Matching works the way a browser's find bar does: it ignores case and accents, so "jose" marks "José", in the language of the nearest `lang`, and marks every match. Set `match-case`, `match-diacritics` or `whole-words` to be stricter, as the find bar's options are. Nothing is marked while `query` is empty.

The text stays its own text content, so it's on the page before Slab loads, and it's still the text that names whatever it's in. An Option holding a Highlight is still named "José Martínez" and still found by typing, and only its marks change. Change the text however your framework changes text, and it's marked again. Elements inside it are read as their text, so put the Highlight inside a link or a `<strong>`, not the other way around.

A `<mark>` is yellow until you style it. Style the matches with `::part(mark)`.

## Shadow roots

Highlight marks only its own text content, and text content stops at shadow roots. Text another element renders in its shadow root, such as a [Format Number](../format-number/)'s inside a Highlight, isn't read or marked. A Highlight outside a shadow root can't reach into it either, so it can't mark text a component renders for itself. Instead:

- Put the Highlight in the shadow root. A Highlight works in any root, so a component of your own can render one around its text, with the query passed down as a property.
- Give it the text itself. Format a number or a date with `Intl` and put the string in the Highlight, rather than an element that renders the string in its shadow root.
- Use the [CSS Custom Highlight API](https://developer.mozilla.org/en-US/docs/Web/API/CSS_Custom_Highlight_API) for text you can't change, such as a page-wide search over other libraries' components. Its ranges can be in any shadow root, but a `::highlight()` rule only styles text in the root its stylesheet is in, and screenreaders don't hear its highlights, as they can hear a `<mark>`.

## Search results

Set every result's `query` to what's typed, as the search above does:

<slab-tabs class="frameworks-tabs" label="Framework">
<slab-tabs-tab panel="React">React</slab-tabs-tab>
<slab-tabs-tab panel="Lit">Lit</slab-tabs-tab>
<slab-tabs-tab panel="Vue">Vue</slab-tabs-tab>
<slab-tabs-tab panel="Svelte">Svelte</slab-tabs-tab>
<slab-tabs-tab panel="Ember">Ember</slab-tabs-tab>
<slab-tabs-tab panel="HTML">HTML</slab-tabs-tab>

<slab-tabs-panel name="React">

```jsx
function Results({ query, people }) {
  return (
    <ul>
      {people.map((person) => (
        <li key={person.id}>
          <slab-highlight query={query}>{person.name}</slab-highlight>
        </li>
      ))}
    </ul>
  );
}
```

</slab-tabs-panel>

<slab-tabs-panel name="Lit">

```js
render() {
  return html`<ul>
    ${this.people.map(
      (person) =>
        html`<li>
          <slab-highlight query=${this.query}>${person.name}</slab-highlight>
        </li>`,
    )}
  </ul>`;
}
```

</slab-tabs-panel>

<slab-tabs-panel name="Vue">

```vue
<template>
  <ul>
    <li v-for="person in people" :key="person.id">
      <slab-highlight :query="query">{{ person.name }}</slab-highlight>
    </li>
  </ul>
</template>
```

</slab-tabs-panel>

<slab-tabs-panel name="Svelte">

```svelte
<ul>
  {#each people as person (person.id)}
    <li>
      <slab-highlight {query}>{person.name}</slab-highlight>
    </li>
  {/each}
</ul>
```

</slab-tabs-panel>

<slab-tabs-panel name="Ember">

```gjs
<template>
  <ul>
    {{#each @people as |person|}}
      <li>
        <slab-highlight query={{@query}}>{{person.name}}</slab-highlight>
      </li>
    {{/each}}
  </ul>
</template>
```

</slab-tabs-panel>

<slab-tabs-panel name="HTML">

```html
<slab-search-field label="Search the crew"></slab-search-field>

<ul id="results">
  <li><slab-highlight>Marisol Peña</slab-highlight></li>
  <li><slab-highlight>José Martínez</slab-highlight></li>
</ul>

<script type="module">
  const search = document.querySelector('slab-search-field');

  search.addEventListener('input', () => {
    for (const highlight of document.querySelectorAll(
      '#results slab-highlight',
    )) {
      highlight.query = search.value;
    }
  });
</script>
```

</slab-tabs-panel>

</slab-tabs>

In an [Autocomplete](../autocomplete/) or a [Combobox](../combobox/), set it when they dispatch "search", from their `query`, and in a [Command Palette](../command-palette/) when it dispatches "input". Their filters ignore case but not accents, so add `match-diacritics` for the marks to agree with the Options they keep:

```html
<slab-autocomplete label="Crew" placeholder="Search">
  <slab-option value="marisol">
    <slab-highlight match-diacritics>Marisol Peña</slab-highlight>
  </slab-option>
</slab-autocomplete>

<script type="module">
  const autocomplete = document.querySelector('slab-autocomplete');

  autocomplete.addEventListener('search', () => {
    for (const highlight of autocomplete.querySelectorAll('slab-highlight')) {
      highlight.query = autocomplete.query;
    }
  });
</script>
```

Screenreaders read the text as it is. Some say "highlight" or "mark" around each match, and others don't, so don't let a mark be the only way to tell a result matched.
