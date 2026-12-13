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
