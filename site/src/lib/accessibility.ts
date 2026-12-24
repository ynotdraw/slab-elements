// What Slab does for accessibility, how it's tested, and what hasn't been
// checked yet, in the same shape as Get started so the page and its Markdown
// twin share one renderer. Keep it to what's true today: when a screen reader
// pass is done, say which one, on what, and when.
import { type Section } from './get-started.ts';

export const title = 'Accessibility';

export const summary =
  "What Slab does for accessibility, how it's tested, and what I haven't checked yet.";

const issues = 'https://github.com/ynotdraw/slab-elements/issues';

export const sections: Section[] = [
  {
    id: 'what-slab-does',
    heading: 'What Slab does',
    text: "Each element is built on the native element it matches, where there is one, so it gets that element's semantics from the browser instead of rebuilding them in ARIA. Slab adds what the browser doesn't do. That means keyboard and focus handling, ARIA where no native element fits, labels and descriptions wired to the right element, validation messages, and announcements for changes that wouldn't be read out otherwise.",
  },
  {
    id: 'apg',
    heading: 'Following the APG',
    text: "Where the [WAI-ARIA Authoring Practices Guide](https://www.w3.org/WAI/ARIA/apg/) has a pattern for a component, I follow it as closely as I can, from its roles and states to its keyboard. Each component's page links the pattern it follows, next to what it's built on. Some components, like Toast, Popover and Tour, have no pattern there, so I went by the ARIA spec and the native element closest to them. Here's where Slab doesn't do quite what the APG does, and why.",
    points: [
      {
        title: 'Native elements first',
        text: 'Checkbox, Switch, Slider, Meter and the fields are built on native elements, not the ARIA versions of them in the APG. The APG says to use native HTML where you can, and browsers and screenreaders know those best.',
      },
      {
        title: 'Splitter',
        text: "It reads as a slider, not a separator. Screenreaders on phones can move a slider with a swipe, but not a separator. Its keys are the APG's window splitter's.",
      },
      {
        title: 'Accordion',
        text: 'Each item is a native `<details>`, so the browser gives its summary the expanded state, instead of a button with `aria-expanded`. Tab moves between items. I left out the arrow keys between headers, which the APG lists as optional.',
      },
      {
        title: 'Date pickers',
        text: "The Calendar opens in a non-modal popover, not the APG's modal dialog, so Escape or a click outside closes it like any popover. The field stays a native date input you can type into.",
      },
      {
        title: 'Dialog and Drawer',
        text: "`show()` opens them non-modal, as it does a native `<dialog>`. The APG's pattern only covers modal dialogs, which is what `showModal()` and `modal` give you.",
      },
      {
        title: 'Navigation Menu and Navigation Tree',
        text: "They aren't a menu or a tree, on purpose. The APG saves those for app-style commands and choices, so both follow its disclosure navigation example instead: links, plus buttons that show more links. Tab moves through them, as through any links.",
      },
      {
        title: 'Nested Table rows',
        text: "A Table stays a table when its rows nest, since ARIA only lets a treegrid's rows say their level and position. Each parent's toggle button says whether it's expanded. For rows that are announced as a tree, use a Data Grid, which becomes a treegrid when its rows nest.",
      },
    ],
  },
  {
    id: 'tested',
    heading: 'What every change is tested for',
    text: "Every change runs the whole suite in the latest Chromium, Firefox and WebKit. Axe checks every element for known violations. ARIA snapshot tests pin down each element's roles, names and states, so any change to them shows up in review. Keyboard tests cover what each element does with the keyboard, including in right-to-left layouts, and some elements also have tests for forced colors and reduced motion.",
  },
  {
    id: 'audited',
    heading: 'What I checked beyond that',
    text: "In October 2026 I audited the semantics, keyboard support and announcements of all 52 elements Slab had then, mostly by reading Chromium's accessibility tree, and fixed everything I found. That covered things like forced colors, right-to-left arrow keys, typing with an input method editor, validation messages and live announcements.",
  },
  {
    id: 'by-hand',
    heading: 'What I checked by hand',
    text: "In November 2026 I went through the 21 elements most likely to go wrong with VoiceOver on macOS in Chrome, step by step. Those were the composite ones, like Combobox, Menu, Tree and Calendar, and the ones that announce changes, like Toast and Tags Input. I went through the nine riskiest in Safari too, which were Combobox, Select, Listbox, Menu, Tree, Calendar, Command Palette, Slider and Range Slider. Most did what they should, and I fixed the gaps I found. I did my best, but I build components. I'm not an accessibility specialist, and I don't rely on a screen reader every day.",
  },
  {
    id: 'not-yet',
    heading: "What I haven't checked yet",
    text: "I haven't checked the other 12 of those 21 in Safari yet. I haven't tried NVDA, JAWS or TalkBack either, or voice control or switch access. The rest of the elements lean more on their native elements, and I haven't checked those by hand. Automated tools only catch some problems, and screen readers differ from each other and from the accessibility tree a browser builds.",
  },
  {
    id: 'yours',
    heading: "What's up to you",
    text: 'Slab is headless, so how an element looks is up to you, and so is a lot of what makes it accessible, like color contrast, focus rings, target sizes and clear labels. Slab gives you building blocks, so whether your app meets WCAG depends on how you use and style them.',
  },
  {
    id: 'report',
    heading: 'Tell me what you find',
    text: `If an element doesn't work with your assistive technology, please [open an issue](${issues}/new?template=accessibility.yml) with what you used and what you heard. Pull requests are welcome too.`,
  },
];
