// Rendering Slab on a server. In the same shape as Get started, so the page
// and its Markdown twin share one renderer.
import { type Section } from './get-started.ts';

export const title = 'Server rendering';

export const summary =
  "Send Slab's elements from your server with their insides already there, so there's something to see before your JavaScript loads.";

export const sections: Section[] = [
  {
    id: 'how',
    heading: 'How it works',
    text: "Without server rendering, an element is an empty tag until its module loads in the browser. With it, your server sends what's inside the element too, as [declarative shadow DOM](https://developer.mozilla.org/en-US/docs/Web/API/Web_components/Using_shadow_DOM#declaratively_with_html). The browser shows it right away, with your `::part()` styles on it. A field has its label and value, a Disclosure opens, and a closed Dialog stays closed.",
    coda: "It's optional. If you don't set it up, everything works the way it always has. Slab uses [Lit's server rendering](https://lit.dev/docs/ssr/overview/), which is still part of Lit Labs, so its packages may change.",
  },
  {
    id: 'node',
    heading: 'With Node.js',
    text: 'Add `@lit-labs/ssr`, import the elements you use on the server as well as in the browser, and render your page with its `html` and `render()`.',
    code: {
      code: `import { createServer } from 'node:http';
import { html, render } from '@lit-labs/ssr';
import { RenderResultReadable } from '@lit-labs/ssr/lib/render-result-readable.js';
import 'slab-elements/text-field.js';

createServer((request, response) => {
  response.setHeader('Content-Type', 'text/html; charset=utf-8');

  const page = html\`<!doctype html>
    <html lang="en">
      <body>
        <slab-text-field label="Name" value="Ada"></slab-text-field>
        <script type="module" src="/app.js"></script>
      </body>
    </html>\`;

  new RenderResultReadable(render(page)).pipe(response);
}).listen(3000);`,
      label: 'server.js',
      lang: 'js',
    },
    coda: '`app.js` imports `slab-elements/server-rendering.js`, and then `slab-elements/text-field.js`, as it would without a server. Any framework with a Lit integration can render Slab the same way.',
  },
  {
    id: 'next',
    heading: 'With Next.js',
    text: "Add `@lit-labs/ssr` and `@lit-labs/ssr-react`, and make the second one your JSX import source. Then import `slab-elements/server-rendering.js` and your elements from a client component. I've tested this with Next.js 16 and React 19.",
    code: {
      code: `{
  "compilerOptions": {
    "jsx": "react-jsx",
    "jsxImportSource": "@lit-labs/ssr-react"
  }
}`,
      label: 'tsconfig.json',
      lang: 'json',
    },
    coda: "One thing to watch, with or without server rendering: when React takes over HTML from a server, it doesn't attach a custom element's `on` handlers, like `oninput`, until the element renders again. It's [a bug in React](https://github.com/facebook/react/issues/35446). Until it's fixed, add those listeners in an effect, with a ref and `addEventListener()`. Read the element's value there too, in case someone typed before the effect ran.",
  },
  {
    id: 'astro',
    heading: 'With Astro',
    text: "Add `@semantic-ui/astro-lit` and `@lit-labs/ssr`, and put the integration in `astro.config.mjs`, as `integrations: [lit()]`. Then export your elements from a file of your own that imports `server-rendering.js` first. I've tested this with Astro 7.",
    code: {
      code: `import 'slab-elements/server-rendering.js';

export { default as TextField } from 'slab-elements/text-field.js';`,
      label: 'elements.js',
      lang: 'js',
    },
    coda: 'Import each element from there and use it by its class, as `<TextField client:load label="Name" />`. It needs `client:load` or another client directive so it works in the browser too. A tag you write as `<slab-text-field>` in an Astro file isn\'t rendered on the server. It fills in once its module loads.',
  },
  {
    id: 'browser',
    heading: 'In the browser',
    text: "Once an element's module loads, it renders again in place of what the server sent, before the browser paints. So it doesn't matter if the server got something wrong that only the browser knows, like the time zone. ",
    code: {
      code: `import 'slab-elements/server-rendering.js';
import 'slab-elements/text-field.js';`,
      label: 'app.js',
      lang: 'js',
    },
    coda: "Import `server-rendering.js` before your elements. If someone started before your JavaScript arrived, it keeps what they typed, checked or opened, and their focus. The element dispatches `input` and `change` for it as soon as it's running. A listener you add in the same script hears them. If you add one later, read the element's `value` or `checked` when you do. Without the import everything still renders, but what they did is lost. It's separate so a page that isn't rendered on a server doesn't load it. You don't need Lit's hydration module for Slab. If your page loads it for Lit elements of your own, the two work together.",
  },
  {
    id: 'before',
    heading: 'Before your JavaScript loads',
    text: "A server renders each element without knowing what's around it or inside it. A few things help with that.",
    points: [
      {
        title: 'Hide what starts hidden',
        text: "Tabs and Wizard hide their other panels once they're running. Put `hidden` on those panels yourself, and `selected` on the first Tab, so they don't all show at first.",
      },
      {
        title: 'Say the language',
        text: "An element can't see the page's `lang` on the server. If yours isn't English, put `lang` on the element itself, and register your strings on the server too.",
      },
      {
        title: 'Style with attributes too',
        text: '`:state()` matches only once an element is running. For a state that matters at first, match the attribute as well, like `slab-checkbox:not(:defined)[checked]`.',
      },
      {
        title: "Don't hide the element",
        text: "If you have a `:not(:defined)` rule that hides an element until it's ready, take it out, or it'll hide what the server sent.",
      },
    ],
  },
  {
    id: 'limits',
    heading: 'What waits for the browser',
    text: "Clicks need your JavaScript, so a Menu won't open and a Tab won't switch until it loads. The text in a Textarea or Token Field shows up then too, because Lit can't put text in a `<textarea>` on a server. Until then it looks empty, and if someone types in it, what they typed replaces the text it had. And elements that arrange what you put in them, like Breadcrumb, Steps and Table of Contents, show their items first and lay them out after, so they can move a little.",
  },
];
