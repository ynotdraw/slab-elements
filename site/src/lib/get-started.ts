// The Get started guide, written once for both the page and its Markdown twin.
// Text is plain, with `code` spans, **bold** and [links](path). A link's path is from
// the site's root, written as the page's URL ("components/form/", or "" for
// the home page), and each renderer turns it into its own kind of link.

import { version } from '../../../package.json';

export type Section = {
  code?: {
    code: string;
    label: string;
    lang: 'css' | 'html' | 'js' | 'json' | 'sh' | 'ts';
  };
  // Text after the code, if any.
  coda?: string;

  // A live example after the text: markup the page renders, and the CSS that
  // styles it, both shown under it. The page registers the elements in it.
  example?: { css: string; html: string };
  heading: string;
  id: string;

  // Tiles after the text, each a short title over a sentence, for what's
  // worth more than a line in a paragraph.
  points?: { text: string; title: string }[];

  // Numbers after the text, each large over its label, as on a release's
  // page.
  stats?: { label: string; value: string }[];

  text: string;
};

export const title = 'Get started';

export const summary =
  'Install Slab, import the elements you use, and make them yours.';

export const sections: Section[] = [
  {
    id: 'install',
    heading: 'Install it',
    text: 'Slab is one package, `slab-elements`, with Lit as a peer dependency.',
    code: { code: 'pnpm add slab-elements lit', label: 'Terminal', lang: 'sh' },
  },
  {
    id: 'import',
    heading: 'Import what you use',
    text: 'Each element is its own module, and importing it registers its tag. Import the ones you use, and nothing else ships. An element made of parts, like Tabs, has a module for each part.',
    code: {
      code: `import 'slab-elements/switch.js';

import 'slab-elements/tabs.js';
import 'slab-elements/tabs.tab.js';
import 'slab-elements/tabs.panel.js';`,
      label: 'main.js',
      lang: 'js',
    },
    coda: 'Any bundler resolves the imports, or an [import map](get-started/#cdn) does without one.',
  },
  {
    id: 'cdn',
    heading: 'Or skip the install',
    text: 'To try Slab, or for a page with no build step, load it from a CDN. An import map tells the browser where `slab-elements` and Lit are, so the same imports work in a plain HTML file. Lit is four packages under the hood, so each gets a line.',
    code: {
      code: `<script type="importmap">
  {
    "imports": {
      "slab-elements/": "https://cdn.jsdelivr.net/npm/slab-elements@1/dist/",
      "lit": "https://cdn.jsdelivr.net/npm/lit@3/index.js",
      "lit/": "https://cdn.jsdelivr.net/npm/lit@3/",
      "lit-html": "https://cdn.jsdelivr.net/npm/lit-html@3/lit-html.js",
      "lit-html/": "https://cdn.jsdelivr.net/npm/lit-html@3/",
      "lit-element/": "https://cdn.jsdelivr.net/npm/lit-element@4/",
      "@lit/reactive-element": "https://cdn.jsdelivr.net/npm/@lit/reactive-element@2/reactive-element.js",
      "@lit/reactive-element/": "https://cdn.jsdelivr.net/npm/@lit/reactive-element@2/"
    }
  }
</script>

<script type="module">
  import 'slab-elements/switch.js';
</script>

<slab-switch label="Notifications"></slab-switch>`,
      label: 'index.html',
      lang: 'html',
    },
    coda: `\`@1\` is the latest 1.x. Pin an exact version, like \`slab-elements@${version}\`, so a page doesn't change under you. Every [component's](components/) example has an "Open in StackBlitz" button too, for a project you can change and run in the browser.`,
  },
  {
    id: 'use',
    heading: 'Use it like a native element',
    text: 'You set attributes and listen for events, like you would on any built-in element. The events are the ones its native element fires, like "change", "input" and "toggle", and they bubble, so you can listen higher up too.',
    code: {
      code: `<slab-switch label="Notifications" name="notifications"></slab-switch>

<script type="module">
  import 'slab-elements/switch.js';

  const toggle = document.querySelector('slab-switch');

  toggle.addEventListener('change', () => {
    console.log(toggle.checked);
  });
</script>`,
      label: 'index.html',
      lang: 'html',
    },
    coda: 'Every control needs a `label`. While you develop on localhost, one without throws, so a missing one shows up early. `hide-label` hides it from view and keeps it for screenreaders. Like a native control, the `checked` and `value` attributes are where it starts, and the properties are where it is now.',
  },
  {
    id: 'frameworks',
    heading: 'In your framework',
    text: "There's no wrapper package. The tag is the component, in React, Vue, Svelte, Ember, Rails, or plain HTML. React 19 and Svelte listen for an event through `on` and its exact name, such as `onchange` or `oncopy-error`, Ember's `{{on}}` takes the exact name too, and Vue needs to know which tags are custom elements. The [home page](#usage) shows the same Disclosure in each.",
    code: {
      code: `import vue from '@vitejs/plugin-vue';

export default {
  plugins: [
    vue({
      template: {
        compilerOptions: {
          isCustomElement: (tag) => tag.startsWith('slab-'),
        },
      },
    }),
  ],
};`,
      label: 'vite.config.js',
      lang: 'js',
    },
  },
  {
    id: 'server',
    heading: 'On the server',
    text: "Slab works with Next.js, Nuxt, SvelteKit, Astro, Ember and Rails. You can import an element on the server without breaking anything. The tag is sent as you wrote it, and the element takes over in the browser once its module loads. One thing to watch: that module has to reach the browser. With server components, import it from a client one. Your server can also send what's inside each element, so there's something to see before then. [Server rendering](server-rendering/) shows how.",
    code: {
      code: `'use client';

import 'slab-elements/switch.js';

export default function Notifications() {
  return <slab-switch label="Notifications" name="notifications" />;
}`,
      label: 'notifications.jsx',
      lang: 'js',
    },
    coda: "Before an element is defined, there's nothing of it to see unless your server rendered it. Use `:not(:defined)` to hold its space, or to hide what's slotted into it, until it's ready.",
  },
  {
    id: 'forms',
    heading: 'Put it in a form',
    text: "Slab's controls are form-associated, so they work in a plain `<form>` the way an `<input>` does. They submit their `name` and `value`, reset with the form, and come back when the browser restores the page. Validation is the native element's too: `required`, `pattern` and the rest mean what they mean on an `<input>`, and `checkValidity()`, `reportValidity()` and `setCustomValidity()` work the same.",
    code: {
      code: `<form>
  <slab-text-field
    label="Email"
    name="email"
    type="email"
    required
  ></slab-text-field>

  <slab-checkbox
    label="Send me updates"
    name="updates"
    value="yes"
  ></slab-checkbox>

  <button>Sign up</button>
</form>`,
      label: 'index.html',
      lang: 'html',
    },
    coda: "There's a [`<slab-form>`](components/form/) too, if you'd like the form itself to be a Slab element.",
  },
  {
    id: 'style',
    heading: 'Style it',
    text: "Nothing ships styled, so an element has no size and nothing to see until you give it one. Reach its pieces with `::part()` and its conditions with `:state()`. Every component's page lists both.",
    code: {
      code: `slab-checkbox::part(checkbox) {
  block-size: 1rem;
  border: 1px solid currentcolor;
  inline-size: 1rem;
}

slab-checkbox:state(checked)::part(checkbox) {
  background-color: currentcolor;
}`,
      label: 'styles.css',
      lang: 'css',
    },
    coda: 'Popovers, menus and dialogs close to `display: none`, as their native elements do. [Animate opening and closing](animation/) shows how to transition them in and out anyway.',
  },
  {
    id: 'subclass',
    heading: 'Make it your own',
    text: "To go further, subclass it, set `styles`, and register it under a tag of your own. Slab's functional styles, like a label that's hidden but still read, survive yours. Import the class from its class module, so `slab-checkbox` isn't registered along with yours.",
    code: {
      code: `import Checkbox from 'slab-elements/checkbox.class.js';
import { css } from 'lit';

customElements.define(
  'acme-checkbox',
  class extends Checkbox {
    static styles = css\`
      /* ... */
    \`;
  },
);`,
      label: 'acme-checkbox.js',
      lang: 'js',
    },
    coda: "Every [component's page](components/) has a styled version to start from, with its source to copy and change.",
  },
  {
    id: 'register',
    heading: 'Register your own tags',
    text: 'Importing `slab-elements/tabs.js` registers `slab-tabs`. For a micro-frontend, a scoped registry, or a page that might load two versions of Slab, import `slab-elements/tabs.class.js` instead. It exports the same class and registers nothing, so the tag names and the registry are yours. Every element has one, beside the module that registers it.',
    code: {
      code: `import Tabs from 'slab-elements/tabs.class.js';
import Tab from 'slab-elements/tabs.tab.class.js';
import Panel from 'slab-elements/tabs.panel.class.js';

customElements.define('acme-tabs', Tabs);
customElements.define('acme-tab', Tab);
customElements.define('acme-tab-panel', Panel);`,
      label: 'main.js',
      lang: 'js',
    },
    coda: 'Register the parts too, since a class module registers none of them. Elements find their parts by class rather than by tag, so any names work. Date Picker, Date Range Picker and Date Time Picker render a Calendar in their shadow roots, from a registry of their own in browsers with scoped registries: Chrome 146, Safari 26 and Firefox 159. In older ones, register Calendar from `slab-elements/calendar.class.js` as `slab-calendar` too.',
  },
  {
    id: 'words',
    heading: 'Your words, in any language',
    text: 'Slab brings little text of its own. Where an element has to make some, mostly names for screenreaders, it\'s English until you translate it. Register your language\'s words once, and every element whose nearest `lang` is that language uses them. "fr-CA" takes "fr" for anything it leaves out, and English after that. Text built from a value, like Pagination\'s "Page 3", is a function, so you can word and order it for your language.',
    code: {
      code: `import { registerStrings } from 'slab-elements/strings.js';

registerStrings('de', {
  alertDismiss: 'Schließen',
  paginationPage: (page) => \`Seite \${page}\`,
});`,
      label: 'main.js',
      lang: 'js',
    },
    coda: "`Strings` lists every one. An attribute or property on an element, like Alert's `dismiss-label`, still wins, for the one place you want different words.",
  },
  {
    id: 'announce',
    heading: 'Announce your own changes',
    text: "Some changes have nothing on the page to say them, like an autosave or a search that found 12 results. `announce()` has screenreaders read a message, the way Slab's own elements tell them how many Options a filter left. It calls the browser's `ariaNotify()` where there is one, and uses live regions where there isn't, so you don't have to keep one in your page.",
    code: {
      code: `import { announce } from 'slab-elements/announce.js';

announce('Saved');
announce('Could not save', { priority: 'high' });`,
      label: 'main.js',
      lang: 'js',
    },
    coda: "`priority: 'high'` interrupts what's being read, so keep it for errors. Pass the element a message is about as `source`, and it's read in that element's language. Inside a modal dialog, where the rest of the page is inert, the message is read from the dialog.",
  },
  {
    id: 'typescript',
    heading: 'TypeScript',
    text: "The types come with the package. Each element adds its tag to `HTMLElementTagNameMap`, so `document.querySelector('slab-switch')` is typed as Slab's `Switch`. For your templates, import your framework's types once, and every tag's properties are checked, so a misspelled `hideLabel` or a wrong `orientation` is a type error.",
    code: {
      code: `// React. Or 'slab-elements/svelte.js' for Svelte 5,
// 'slab-elements/vue.js' for Vue, or 'slab-elements/ember.js'
// for Ember with Glint.
import type {} from 'slab-elements/react.js';`,
      label: 'slab.d.ts',
      lang: 'ts',
    },
    coda: 'Events are typed too: a handler such as `oncopy-error` in React and Svelte, `@copy-error` in Vue, or `{{on "copy-error"}}` in Ember, gets the event with the element as its `currentTarget`. In Ember, Glint checks the attributes of each tag, by their names in HTML, such as `hide-label`. For any other framework, `slab-elements/jsx.js` has `SlabElementProps`, every tag and its properties, and `SlabElementEvents`, every tag and its events.',
  },
  {
    id: 'editors',
    heading: 'In your editor',
    text: 'Slab comes with what editors need to autocomplete its tags in plain HTML. Type `<slab-` and you get every tag, its attributes, and the values one such as `placement` takes, with what each does on hover. In CSS, you get its `::part()` and `:state()` names. WebStorm and the other JetBrains editors find it on their own. For VS Code, and editors built on it such as Cursor, point your workspace settings at it.',
    code: {
      code: `{
  "html.customData": [
    "./node_modules/slab-elements/dist/vscode.html-custom-data.json"
  ],
  "css.customData": [
    "./node_modules/slab-elements/dist/vscode.css-custom-data.json"
  ]
}`,
      label: '.vscode/settings.json',
      lang: 'json',
    },
    coda: "Both are built from `custom-elements.json` each release, so they match the version you've installed.",
  },
  {
    id: 'testing',
    heading: 'Test it in a browser',
    text: "Test what you build with Slab in a real browser. Playwright, Cypress, WebdriverIO and Vitest's browser mode all work well. Why not jsdom or happy-dom? Slab leans on things like popovers, form association and custom states, and they don't have enough of those for an element to even render.",
    coda: "The good news is that you find a Slab element the same way you find a native one. Playwright's `getByRole()` and `getByLabel()` reach through shadow roots, so `getByRole('switch', { name: 'Notifications' })` finds a Switch. From there, assert on `checked`, `value` and its events. That's how Slab tests itself. For a Select, a Menu or a Calendar, which take a few steps to drive, Slab ships [testers for Playwright](testing/) that take them for you.",
  },
  {
    id: 'browsers',
    heading: 'Browsers',
    text: 'Slab needs Chrome and Edge 125, Firefox 126, or Safari 17.4, on desktop or mobile, or anything newer. Those are the first versions with both popovers and custom states, which every element depends on, and from 1.0, raising them waits for a major version. Slab is tested in the latest Chromium, Firefox and WebKit.',
    coda: "Where a browser hasn't caught up on a newer feature, Slab uses it where it's there and leaves the platform's behavior where it isn't. Without CSS anchor positioning, for example, a popover is centered instead of placed beside its anchor, and without ARIA element reflection, an `aria-labelledby` or `aria-describedby` on the host doesn't reach the element inside. Every element still works in those browsers, just with fewer extras.",
  },
  {
    id: 'size',
    heading: 'What it weighs',
    text: "You only ship what you import. Here's what a few elements cost, minified and gzipped, each on its own without Lit. Elements share code too, so two cost less than their sum.",
    stats: [
      { label: 'Dialog', value: '1.9 kB' },
      { label: 'Checkbox', value: '3.8 kB' },
      { label: 'Select', value: '9.3 kB' },
      { label: 'Combobox', value: '13.2 kB' },
      { label: 'Lit, once', value: '6.8 kB' },
      { label: 'Every element, with Lit', value: '97 kB' },
    ],
    coda: 'Tooltip is about 3 kB, Calendar 5 kB and Menu 6.5 kB.',
  },
  {
    id: 'api',
    heading: 'What you can count on',
    text: "Everything a component's page lists is public: its module and class module, its tag, attributes, properties, methods, events, slots, parts, states and custom properties. So are `registerStrings()`, `announce()` and the framework types. From 1.0, changing any of them waits for a major version. A minor version adds to them, and a patch fixes them without changing what they are.",
    coda: "Everything else is Slab's own and can change in any release: a member or event whose name starts with `private`, anything marked `@internal`, `slab-elements/library/*`, and whatever is in a shadow root other than its parts. Coming from 0.x? [Upgrade to 1.0](upgrade/) lists what changed.",
  },
  {
    id: 'deprecations',
    heading: 'How things go away',
    text: "From 1.0, nothing public is removed or renamed without warning. It's deprecated in a minor release first, and keeps working, unchanged, until the next major version removes it. A deprecated attribute, property or method says so on its component's page, with what to use instead, and its `@deprecated` tag has your editor strike it through. Each deprecation is in its release's notes.",
    coda: 'Every major version lists what it removes, and what to do about each, in its upgrade guide, as [Upgrade to 1.0](upgrade/) does for 0.x.',
  },
  {
    id: 'conventions',
    heading: 'The same everywhere',
    text: 'Elements that do the same thing do it the same way, so once you know one, the rest feel familiar.',
    points: [
      {
        title: 'Picking more than one',
        text: '`multiple` lets more than one be chosen, and `value` is the first of `values`.',
      },
      {
        title: 'Numbers',
        text: "A number is a number where the native element's is, as on Meter and Progress. On Slider and Number it's a string, like a native input's, and `valueAsNumber` gives you the number.",
      },
      {
        title: 'Opening and closing',
        text: 'Anything with `open` dispatches a "toggle" `ToggleEvent` that doesn\'t bubble, like a popover. Popups such as Select, Menu and Tooltip dispatch "beforetoggle" first, and you can cancel it to keep one closed.',
      },
      {
        title: 'Read-only',
        text: "`readonly` is on the fields you type into, like Combobox and Tags Input, and on Rating. The value stays focusable and still submits. Controls a native `readonly` does nothing to, like Checkbox, Select and Slider, don't have it.",
      },
      {
        title: 'Sets of choices',
        text: "In a form, use Checkbox Group or Radio Group. Toggle buttons aren't form controls.",
      },
    ],
  },
  {
    id: 'compare',
    heading: 'How it compares',
    text: "Slab isn't the only option. React Aria, Base UI and Radix are built for React. Headless UI is for React and Vue, and Ark UI reaches a few more frameworks with a package for each. Web Awesome and Shoelace are custom elements like Slab, and they come with a design of their own to theme. **Slab comes with none, so there's nothing to override.**",
    points: [
      {
        title: 'Any framework, or none',
        text: "One package works in React, Vue, Svelte, Ember, a server-rendered template or a plain HTML file. If you switch frameworks, your components don't have to change.",
      },
      {
        title: 'Forms without glue',
        text: "Slab's controls are form-associated. A `<form>` submits, validates and resets them, with nothing to wire up.",
      },
      {
        title: 'What you already know',
        text: "Events, methods and validation work the way `<input>` and `<dialog>` do, so there's not much new to learn.",
      },
      {
        title: 'Only what you import',
        text: 'Each element is its own module and only a few kilobytes. See [What it weighs](get-started/#size) for the numbers.',
      },
    ],
    coda: "It's not all free, though. An element is empty markup until its script runs, where a React library can render on the server. Slab needs the [browsers](get-started/#browsers) above, with no fallbacks for older ones. And you style through `::part()` and `:state()` instead of class names, so utility classes reach an element's host and what you slot into it, but not its insides. For more, see [Slab vs Web Awesome and Shoelace](compare/web-awesome/) and [Slab vs React Aria, Radix and Base UI](compare/react-aria/).",
  },
];

const escape = (text: string) =>
  text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');

const link = /\[([^\]]+)\]\(([^)]*)\)/g;

// A link to another site, which is left as it is rather than made a path.
const external = /^https?:\/\//;

/**
 * Text as HTML, with `code` spans, **bold** and links. `base` is put in front of each
 * link but one to another site.
 */
export function html(text: string, base: string): string {
  return escape(text)
    .replaceAll(
      link,
      (_, label: string, path: string) =>
        `<a href="${external.test(path) ? '' : base}${path}">${label}</a>`,
    )
    .replaceAll(/`([^`]+)`/g, '<code>$1</code>')
    .replaceAll(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
}

/**
 * Text as Markdown, with each link pointed at the page's Markdown twin, but
 * one to another site.
 */
export function markdown(text: string): string {
  return text.replaceAll(link, (match, label: string, path: string) => {
    if (external.test(path)) {
      return match;
    }

    const [page = '', hash = ''] = path.split('#');
    const twin = page === '' ? 'index.md' : `${page.replace(/\/$/, '')}.md`;

    return `[${label}](${twin}${hash ? `#${hash}` : ''})`;
  });
}

/** A whole guide as Markdown, for its twin. */
export function guideMarkdown(guide: {
  sections: Section[];
  summary: string;
  title: string;
}): string {
  const { sections, summary, title } = guide;

  return [
    `# ${title}`,
    `> ${summary}`,
    ...sections.map(({ code, coda, example, heading, points, stats, text }) =>
      [
        `## ${heading}`,
        markdown(text),
        stats
          ? stats.map(({ label, value }) => `- ${label}: ${value}`).join('\n')
          : '',
        points
          ? points
              .map(({ text, title }) => `- **${title}.** ${markdown(text)}`)
              .join('\n')
          : '',
        example ? `\`\`\`css\n${example.css}\n\`\`\`` : '',
        example ? `\`\`\`html\n${example.html}\n\`\`\`` : '',
        code ? `\`\`\`${code.lang}\n${code.code}\n\`\`\`` : '',
        coda ? markdown(coda) : '',
      ]
        .filter(Boolean)
        .join('\n\n'),
    ),
  ].join('\n\n');
}
