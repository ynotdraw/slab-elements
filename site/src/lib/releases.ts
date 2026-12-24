// The releases page lists every version in the package's CHANGELOG.md, which
// Changesets writes on each release, so it's current without being touched.
// A release with an announcement, a page of its own with live examples, is
// written here by hand. One that's announced before it's published is listed
// first, as upcoming, until the CHANGELOG has it too.

import changelog from '../../../CHANGELOG.md?raw';
import { version as current } from '../../../package.json';
import { linked } from './prose.ts';

export interface Highlight {
  // The component's page, from `src/content/components`, whose summary,
  // example and usage are shown unless they're given here.
  component: string;

  // The styled example, live, when the component's own isn't the one to show.
  example?: string;

  // What changed, a sentence or two, with `code` spans.
  text: string;

  title: string;

  // The headless markup, when the component's own usage isn't the one to show.
  usage?: string;

  // In a TL;DR, a tile across the row, for a wide example.
  wide?: boolean;
}

// News that isn't a component, such as a change to these docs, after the
// highlights.
export interface Note {
  // A component whose usage is shown in each framework, as an example.
  component?: string;
  id: string;

  // A sentence or two, with `code` spans and [links](path) from the site's
  // root.
  text: string;

  title: string;
}

// A smaller addition, a line or two, in a TL;DR announcement.
export interface Addition {
  // From the site's root, such as "components/menu/".
  href: string;
  text: string;
  title: string;
}

// A fix, a line, and the components' pages it's in.
export interface Fix {
  components: string[];
  text: string;
}

// A change that can break what you have, with the code before and after.
export interface Check {
  after: string;
  before: string;

  // The code's language, CSS when it's left out.
  lang?: 'css' | 'html';

  text: string;
  title: string;
}

// Code shown in a spotlight, with the label over it.
export interface Sample {
  code: string;
  label: string;
  lang: 'css' | 'html' | 'js' | 'jsx' | 'ts';
}

// A feature of a TL;DR told at length, after the short version: how it was
// done before, how it's done now, and examples of it, live.
export interface Spotlight {
  after: Sample;
  before: Sample;
  examples: {
    // Shown under the example, or alone when there's nothing live. An
    // example's own markup, headless, when it's left out.
    code?: Sample;

    // Styled markup, live.
    example?: string;

    text: string;
    title: string;
    wide?: boolean;
  }[];

  // The docs to read next, from the site's root.
  href: string;
  id: string;

  // A paragraph or two, with `code` spans.
  lede: string;

  more: string;
  title: string;
}

// A release that's too big to walk through a component at a time is a
// TL;DR instead: its numbers, a few lines, a tile per new component, and
// every fix a line each. The numbers are counted from the rest.
export interface Tldr {
  additions: Addition[];
  checks: Check[];

  // The line under "Before you upgrade", when the checks aren't why the
  // release is the kind it is, such as a small change kept in a minor.
  checksLede?: string;

  fixes: { fixes: Fix[]; title: string }[];

  // The fixes' heading and the line under it, when they're not all from an
  // accessibility audit.
  fixesLede?: string;
  fixesTitle?: string;

  // The short version, a line each, with `code` spans.
  points: string[];

  // A major version's breaking changes are in its upgrade guide rather than
  // in `checks`, and "Before you upgrade" links to each of its sections.
  upgradeGuide?: boolean;

  // Features told at length after the short version, in order.
  spotlights?: Spotlight[];
}

// A release dedicated to someone, at the top of its page.
export interface Dedication {
  // Who wrote it.
  by: string;

  // Where to give in their memory, a sentence with a [link](https://…).
  donation: string;

  // A link to them, such as their GitHub profile.
  href: string;

  // Who it's dedicated to.
  name: string;

  // The dedication, word for word as it was written.
  text: string;
}

export interface Announcement {
  // For the page's description and its card. One sentence.
  summary: string;

  // The page's opening paragraph, with `code` spans.
  intro: string;

  dedication?: Dedication;
  highlights: Highlight[];
  notes?: Note[];
  tldr?: Tldr;
  version: string;
}

export const announcements: Announcement[] = [
  {
    version: '1.6.0',
    summary:
      'Twelve new components, from Token Field and Wizard to Media Controls and Lightbox, Table rows that nest, and lists the user can put in order.',
    intro:
      "1.6.0 brings twelve new components. Wizard walks through a form a step at a time, Transfer List moves Options from one list to another, and Tree Select picks from choices that nest. Token Field is a textarea with @mentions in it, and Message Log is a chat that stays at the newest message. Media Controls and Lightbox are for your videos and photos. Navigation Tree, Table of Contents and Keyboard Shortcut help people get around, and Month Field and Week Field bring two native inputs to every browser. Table and Data Grid rows nest now, like a file browser, and Grid List, Listbox, Table and Data Grid can be put in a new order. It's a minor release, so nothing needs changing.",
    tldr: {
      points: [
        'Twelve new components, each headless, with its keyboard, ARIA and form support done.',
        'Token Field is a real textarea. Type @ and pick a name, and the mention sits in the text as one piece that Backspace takes whole and undo brings back.',
        "Wizard shows a form one step at a time. Next checks the step's fields before moving on, and the last step submits the form.",
        'Transfer List and Tree Select submit what was chosen the way a native `<select>` does.',
        'Media Controls puts controls you can style around your own `<video>` or `<audio>`, and Lightbox shows photos full screen, with swipe, zoom and pan.',
        'Table and Data Grid rows nest with `level`, and expand and collapse. A Data Grid whose rows nest is a treegrid, so screenreaders say how deep each row is.',
        'Grid List, Listbox, Table and Data Grid take `reorderable`, to drag rows or Options into order with a mouse or pen, or move them with the keyboard.',
        '`announce()` has screenreaders read what nothing on the page shows, like "Saved" after an autosave. It\'s the same one Slab\'s own elements use.',
        "Nothing to change. It's all additions and fixes.",
      ],
      additions: [
        {
          title: 'Rows that nest',
          href: 'components/table/#nesting-rows',
          text: 'Give a Table or Data Grid row a `level` and it\'s in the row above it. Parents get a toggle button, and an `expandable` row dispatches "toggle" as it opens, so its children can load then.',
        },
        {
          title: 'Lists in any order',
          href: 'components/grid-list/',
          text: 'Set `reorderable` on Grid List, Listbox, Table or Data Grid. Drag with a mouse or pen, or hold Control or Command and Shift and press Up or Down. Touch still scrolls the list. "move" says when to save the new order.',
        },
        {
          title: 'Announce your own changes',
          href: 'get-started/#announce',
          text: "`announce('Saved')`, from `slab-elements/announce.js`, has screenreaders read a message, with no live region of your own to keep. `priority: 'high'` interrupts, for errors.",
        },
        {
          title: 'Thousands of rows in Grid List',
          href: 'components/grid-list/',
          text: 'Grid List takes `virtual`, as Listbox, Table and Tree do, and lays out only the rows near view. The keys, typeahead and selection still reach every row.',
        },
        {
          title: 'Shortcuts for commands',
          href: 'components/command-palette/',
          text: 'Put a Keyboard Shortcut in a Command Palette\'s Option and its keys run that command, whether the palette is open or not. Options send "run" when they\'re chosen, so one handler covers a click, Enter and the shortcut.',
        },
        {
          title: 'The pattern each one follows',
          href: 'accessibility/#apg',
          text: "Component pages link the ARIA Authoring Practices Guide's pattern they follow, where it has one, and the accessibility page says where Slab does something else, and why.",
        },
      ],
      fixesTitle: 'Fixes',
      fixesLede:
        "I went through every component looking for bugs before this release. A line each, and the components it's in.",
      fixes: [
        {
          title: 'Forms',
          fixes: [
            {
              text: "Enter in a field submits the form with its first submit button, so `submitter` and the button's own `name` and `value` are there, and nothing happens while that button is disabled.",
              components: [
                'text-field',
                'search-field',
                'password-field',
                'number',
                'pin-input',
                'tags-input',
                'combobox',
                'checkbox',
                'radio-group',
                'rating',
                'date-field',
                'date-picker',
                'date-range-field',
                'date-range-picker',
                'date-time-field',
                'date-time-picker',
                'time-field',
              ],
            },
            {
              text: "A date or time that's only partly typed makes its field invalid with `badInput`, as natively, where it used to be submitted as empty.",
              components: [
                'date-field',
                'date-picker',
                'date-range-field',
                'date-range-picker',
                'date-time-field',
                'date-time-picker',
                'time-field',
              ],
            },
            {
              text: "Resetting a form clears a date, time or number that's only partly typed.",
              components: [
                'date-field',
                'date-picker',
                'date-range-field',
                'date-range-picker',
                'date-time-field',
                'date-time-picker',
                'time-field',
                'number',
              ],
            },
            {
              text: 'What the user chose is back when the browser restores a page, such as after the back button.',
              components: [
                'checkbox',
                'checkbox-group',
                'radio-group',
                'switch',
                'listbox',
                'select',
                'rating',
              ],
            },
            {
              text: "Signature Pad keeps and submits its signature while it's hidden, such as by the next step of a form, where it used to submit a blank image.",
              components: ['signature-pad'],
            },
            {
              text: "Resetting a form clears the error that's showing, as a native control stops matching `:user-invalid`.",
              components: [
                'checkbox',
                'checkbox-group',
                'listbox',
                'radio-group',
                'rating',
                'select',
                'switch',
              ],
            },
            {
              text: "A Radio or Checkbox that's removed takes its value with it, and `required` is checked again.",
              components: ['radio-group', 'checkbox-group'],
            },
            {
              text: 'A `value`, `min` or `max` with a month or day that doesn\'t exist, such as "2026-13-45", is ignored instead of throwing. So is removing the `value` of a Calendar with `range`.',
              components: [
                'calendar',
                'date-picker',
                'date-range-picker',
                'date-time-picker',
              ],
            },
            {
              text: "A value that a framework sets to `null` or `undefined`, or whose attribute is removed, is taken as empty instead of throwing. That's `value` in the color components, Pin Input and Tags Input, `swatches` in Color Picker and Color Swatch Picker, and `formatOptions` in Number.",
              components: [
                'color-area',
                'color-picker',
                'color-slider',
                'color-swatch-picker',
                'color-wheel',
                'pin-input',
                'tags-input',
                'number',
              ],
            },
          ],
        },
        {
          title: 'Values and names',
          fixes: [
            {
              text: "A value or position set before the items it names are there applies once they're added.",
              components: [
                'checkbox-group',
                'toggle-group',
                'carousel',
                'tour',
              ],
            },
            {
              text: 'An Option or Tree Item whose text changes is shown, submitted and named by its new text.',
              components: ['select', 'combobox', 'listbox', 'tree'],
            },
            {
              text: "A Field's label is for its new control when the control is replaced, and a Table row's check box is named by its row even when the Cells load later.",
              components: ['field', 'table', 'data-grid'],
            },
            {
              text: "Number drops a `value` that isn't a number, where it used to submit it.",
              components: ['number'],
            },
            {
              text: "Calendar follows the page's language from inside a shadow root.",
              components: ['calendar'],
            },
            {
              text: '`format-options` can have a `minimumFractionDigits` above 1 without throwing.',
              components: ['format-bytes'],
            },
            {
              text: 'A `step` as small as 0.0000001 works, where every value was rounded to 0.',
              components: ['range-slider', 'angle-slider'],
            },
            {
              text: "Marquee's copies of a form control are no longer submitted, and don't uncheck the original radio button.",
              components: ['marquee'],
            },
          ],
        },
        {
          title: 'Keyboard',
          fixes: [
            {
              text: "The arrow keys reach every Slab control in a row, such as a Select or Rating, and it's no longer a Tab stop of its own.",
              components: ['grid-list', 'data-grid'],
            },
            {
              text: "A Toggle Group in a Toolbar no longer keeps the arrow keys to itself. They move through its buttons and on to the Toolbar's other controls.",
              components: ['toolbar', 'toggle-group'],
            },
            {
              text: 'A Radio Group whose `value` names none of its Radios can be reached with Tab.',
              components: ['radio-group'],
            },
            {
              text: "Page Up, Page Down, Control+Home and Control+End stay in a text field that's in an article.",
              components: ['feed'],
            },
            {
              text: 'Arrow keys, Home and End with Alt, Control or Command are left to the browser, such as Alt and Left to go back.',
              components: [
                'radio-group',
                'pin-input',
                'color-swatch-picker',
                'color-picker',
                'tags-input',
                'combobox',
              ],
            },
            {
              text: "The arrow keys, Home and End stay in a Slab field that's in a Toolbar, to move its caret or change its value.",
              components: ['toolbar'],
            },
          ],
        },
        {
          title: 'Dragging and scrolling',
          fixes: [
            {
              text: "A drag keeps to the finger that started it. A second finger, or a palm, doesn't take it over.",
              components: [
                'angle-slider',
                'color-area',
                'color-picker',
                'color-slider',
                'color-wheel',
                'image-compare',
                'range-slider',
                'scroll-area',
                'signature-pad',
                'splitter',
                'table',
              ],
            },
            {
              text: "Items can still be dragged after one is removed while it's being dragged.",
              components: ['sortable-list'],
            },
            {
              text: "A `virtual` list that scrolls to its selected row as it's laid out no longer scrolls the page to it too.",
              components: ['listbox', 'combobox', 'table', 'data-grid', 'tree'],
            },
          ],
        },
        {
          title: 'One inside another',
          fixes: [
            {
              text: "Collapsing a Tree Item, Disclosure or the like doesn't close the Disclosure it's in, or have the Popover it's in dispatch \"toggle\".",
              components: ['disclosure', 'accordion', 'popover'],
            },
            {
              text: "Dismissing a file input's picker doesn't have the Dialog it's in dispatch \"cancel\".",
              components: ['dialog'],
            },
          ],
        },
        {
          title: 'Moved, hidden and removed elements',
          fixes: [
            {
              text: 'A Carousel first shown after it was hidden, such as in a Tabs Panel, is on its current slide.',
              components: ['carousel'],
            },
            {
              text: "A popup that's removed or moved while it's open has `open` set to `false`, so it opens again the next time.",
              components: [
                'combobox',
                'date-picker',
                'date-range-picker',
                'date-time-picker',
                'hover-card',
                'popover',
                'select',
                'tooltip',
                'tour',
              ],
            },
            {
              text: 'Closing inside a shadow root returns focus to where it was, as it does outside one.',
              components: ['popover', 'hover-card', 'tour'],
            },
            {
              text: "Moving one to another place in the page doesn't reset it. A Carousel stays on its slide and keeps rotating, an open Toast is still dismissed on time, and an open Navigation Menu Item still closes on a click outside it.",
              components: ['carousel', 'toast', 'navigation-menu'],
            },
            {
              text: "A Toast that's dismissed or removed right after `show()` stays hidden.",
              components: ['toast'],
            },
          ],
        },
        {
          title: 'Empty lists',
          fixes: [
            {
              text: 'One with no Options no longer throws in development, so it can start empty or be emptied.',
              components: ['listbox', 'autocomplete'],
            },
          ],
        },
      ],
      checks: [],
      spotlights: [
        {
          id: 'mentions',
          title: 'Mentions in a textarea',
          lede: "A textarea holds plain text, so putting an @mention in one meant swapping it for a `contenteditable` editor, and then getting undo, paste, spellcheck and the form's value back yourself. Token Field keeps the textarea. Type `@` and a listbox of its Options opens under what you're typing, filtered as you go. Enter puts one in the text as a token. A token is whole, so Backspace removes all of it, the arrow keys step over it, and undo brings it back. Screenreaders read it as its text, since it's in the textarea like the rest.",
          before: {
            label: '1.5: a contenteditable editor',
            lang: 'html',
            code: `<div
  id="editor"
  aria-label="Message"
  contenteditable
  role="textbox"
></div>
<input name="message" type="hidden" />

<script type="module">
  const editor = document.querySelector('#editor');
  const message = document.querySelector('[name="message"]');

  editor.addEventListener('input', () => {
    message.value = editor.textContent;
  });

  // …and finding the @, the list and its keys,
  // taking a mention out whole, undo, paste
  // and required are yours to do.
</script>`,
          },
          after: {
            label: '1.6: a form control',
            lang: 'html',
            code: `<slab-token-field
  label="Message"
  name="message"
  token-name="mentions"
  required
>
  <slab-option value="u1">Ann Lee</slab-option>
  <slab-option value="u2">Bo Chen</slab-option>
</slab-token-field>

<!-- "Thanks @Ann Lee!" submits
     message=Thanks @Ann Lee! and mentions=u1 -->`,
          },
          examples: [
            {
              title: 'Save it, show it again',
              text: "`value` is the text, and `tokens` lists each token's text, where it starts and the `value` of its Option. Save both, and set `value` and then `tokens` to show the message again.",
              code: {
                label: 'index.js',
                lang: 'js',
                code: `const field = document.querySelector('slab-token-field');

const saved = JSON.stringify({
  tokens: field.tokens,
  value: field.value,
});

const { tokens, value } = JSON.parse(saved);

field.value = value;
field.tokens = tokens;`,
              },
            },
            {
              title: 'Style the tokens',
              text: "Tokens are drawn behind the textarea's text, so give them a background or a shadow, not padding or a bolder weight, which would move the text out of line.",
              code: {
                label: 'index.css',
                lang: 'css',
                code: `slab-token-field::part(token) {
  background-color: lavender;
  border-radius: 4px;
  box-shadow: 0 0 0 2px lavender;
}`,
              },
            },
          ],
          href: 'components/token-field/',
          more: 'Read about Token Field',
        },
        {
          id: 'rows',
          title: 'Rows that nest, and rows that move',
          lede: "Showing folders and files in a Table meant buttons, indents and hiding rows yourself, and a screenreader user never heard how deep a row was. Now a row takes a `level`. The rows stay flat in the markup, each parent followed by its children, and the Table adds the toggle buttons and hides what's collapsed. In a Data Grid, each row also says its level and its place among its siblings. Add `reorderable` and the rows can be put in order too, and a row takes the rows in it along.",
          before: {
            label: '1.5: a button and hidden rows',
            lang: 'html',
            code: `<slab-table-row>
  <slab-table-cell row-header>
    <button id="photos" aria-expanded="false">Photos</button>
  </slab-table-cell>
</slab-table-row>
<slab-table-row class="child" style="display: none">
  <slab-table-cell row-header>Beach.jpg</slab-table-cell>
</slab-table-row>

<script type="module">
  const button = document.querySelector('#photos');

  button.addEventListener('click', () => {
    const expanded = button.ariaExpanded === 'true';
    button.ariaExpanded = String(!expanded);

    for (const row of document.querySelectorAll('.child')) {
      row.style.display = expanded ? 'none' : '';
    }
  });

  // …and rows inside those rows, the arrow keys
  // and each row's level are yours to do.
</script>`,
          },
          after: {
            label: '1.6: a level',
            lang: 'html',
            code: `<slab-table-row>
  <slab-table-cell row-header>Photos</slab-table-cell>
</slab-table-row>
<slab-table-row level="2">
  <slab-table-cell row-header>Beach.jpg</slab-table-cell>
</slab-table-row>`,
          },
          examples: [
            {
              title: 'Files in a Data Grid',
              wide: true,
              text: 'On a name, Right and Left expand and collapse its row. Drag a row by its handle, or hold Control or Command and Shift and press Up or Down.',
              example: `<slab-styled-data-grid aria-label="Files" reorderable>
  <slab-styled-table-head>
    <slab-styled-table-row>
      <slab-styled-table-column-header>Name</slab-styled-table-column-header>
      <slab-styled-table-column-header>Size</slab-styled-table-column-header>
    </slab-styled-table-row>
  </slab-styled-table-head>
  <slab-styled-table-body>
    <slab-styled-table-row expanded>
      <slab-styled-table-cell row-header>Plans</slab-styled-table-cell>
      <slab-styled-table-cell>—</slab-styled-table-cell>
    </slab-styled-table-row>
    <slab-styled-table-row level="2">
      <slab-styled-table-cell row-header>Footings.pdf</slab-styled-table-cell>
      <slab-styled-table-cell>2.1 MB</slab-styled-table-cell>
    </slab-styled-table-row>
    <slab-styled-table-row level="2">
      <slab-styled-table-cell row-header>Garage.pdf</slab-styled-table-cell>
      <slab-styled-table-cell>1.4 MB</slab-styled-table-cell>
    </slab-styled-table-row>
    <slab-styled-table-row>
      <slab-styled-table-cell row-header>Photos</slab-styled-table-cell>
      <slab-styled-table-cell>—</slab-styled-table-cell>
    </slab-styled-table-row>
    <slab-styled-table-row level="2">
      <slab-styled-table-cell row-header>Rebar.jpg</slab-styled-table-cell>
      <slab-styled-table-cell>3.8 MB</slab-styled-table-cell>
    </slab-styled-table-row>
  </slab-styled-table-body>
</slab-styled-data-grid>`,
              code: {
                label: 'index.html',
                lang: 'html',
                code: `<slab-data-grid aria-label="Files" reorderable>
  <slab-table-head>…</slab-table-head>
  <slab-table-body>
    <slab-table-row expanded>
      <slab-table-cell row-header>Plans</slab-table-cell>
      <slab-table-cell>—</slab-table-cell>
    </slab-table-row>
    <slab-table-row level="2">
      <slab-table-cell row-header>Footings.pdf</slab-table-cell>
      <slab-table-cell>2.1 MB</slab-table-cell>
    </slab-table-row>
    <!-- … -->
  </slab-table-body>
</slab-data-grid>`,
              },
            },
            {
              title: 'Options in order',
              text: "Listbox and Grid List take `reorderable` too. Moving an Option doesn't change what's selected, and screenreaders hear where it landed.",
              example: `<slab-styled-listbox label="Pour order" reorderable>
  <slab-styled-option value="footings">Footings</slab-styled-option>
  <slab-styled-option value="house">House slab</slab-styled-option>
  <slab-styled-option value="garage">Garage</slab-styled-option>
  <slab-styled-option value="driveway">Driveway</slab-styled-option>
</slab-styled-listbox>`,
            },
            {
              title: 'Save the order',
              text: 'The item is moved in the DOM, and it dispatches "move". Read the new order from the page.',
              wide: false,
              code: {
                label: 'index.js',
                lang: 'js',
                code: `const listbox = document.querySelector('slab-listbox');

listbox.addEventListener('move', () => {
  const order = [
    ...listbox.querySelectorAll('slab-option'),
  ].map((option) => option.value);

  localStorage.setItem('order', JSON.stringify(order));
});`,
              },
            },
          ],
          href: 'components/table/#nesting-rows',
          more: 'Read about nesting rows',
        },
      ],
    },
    highlights: [
      {
        component: 'token-field',
        title: 'Token Field',
        wide: true,
        text: 'A textarea whose text holds @mentions, /commands and other tokens, picked from a list that opens as you type.',
      },
      {
        component: 'wizard',
        title: 'Wizard',
        wide: true,
        text: "A form split into steps, with Back and Next. Next checks the step's fields first, and the last step submits the form.",
      },
      {
        component: 'transfer-list',
        title: 'Transfer List',
        wide: true,
        text: "Two Listboxes with buttons between them, for choosing some of a long list. What's in the second one is its value.",
      },
      {
        component: 'tree-select',
        title: 'Tree Select',
        text: 'A Select whose popup is a Tree, for choices that nest, such as a category or a folder.',
      },
      {
        component: 'keyboard-shortcut',
        title: 'Keyboard Shortcut',
        text: 'Keys that press a button or focus a field from anywhere on the page, shown as ⌘K on a Mac and Ctrl+K elsewhere.',
      },
      {
        component: 'message-log',
        title: 'Message Log',
        text: "A chat that stays at the newest message until the user scrolls up, and has screenreaders read each one that's added.",
      },
      {
        component: 'navigation-tree',
        title: 'Navigation Tree',
        text: "A sidebar's nested links, which expand and collapse, with the current page marked and its parents opened.",
      },
      {
        component: 'media-controls',
        title: 'Media Controls',
        wide: true,
        text: 'Play, seek, volume, captions and full screen controls you can style, around your own `<video>` or `<audio>`.',
      },
      {
        component: 'lightbox',
        title: 'Lightbox',
        wide: true,
        text: 'A full-screen image viewer. Swipe between images, and zoom with a pinch, a double tap, the wheel or the keyboard.',
      },
      {
        component: 'table-of-contents',
        title: 'Table of Contents',
        wide: true,
        text: 'An "On this page" list, nested by heading, that marks the section being read as the page scrolls.',
      },
      {
        component: 'month-field',
        title: 'Month Field',
        text: 'A native month input in every browser, including desktop Firefox and Safari, which show theirs as a plain text box.',
      },
      {
        component: 'week-field',
        title: 'Week Field',
        text: 'The same for a native week input, with the days each week runs, such as "Week 52, Dec 21 – 27".',
      },
    ],
  },
  {
    version: '1.5.0',
    summary:
      'Seven new components, from Signature Pad and QR Code to an Image Crop and a Floating Panel you move like a window, and two new showcase themes.',
    intro:
      "1.5.0 brings seven new components, for the jobs that used to mean pulling in a library of their own. Signature Pad takes a signature as part of a form. QR Code draws a code for a phone to scan. Image Crop picks the part of an image to keep, Image Compare slides between a before and an after, and Angle Slider picks a direction on a dial. Floating Panel is a dialog you move and resize like a window, and Marquee loops logos or headlines with a button to stop them. The showcase has two new themes too. It's a minor release, so nothing needs changing.",
    tldr: {
      points: [
        'Seven new components, each headless, with its keyboard, ARIA and form support done.',
        "Image Crop puts a crop area on an image that's moved and resized with a pointer or the arrow keys, and `toCanvas()` draws what's in it at the image's own resolution.",
        'Signature Pad is a form control. Its form gets the signature as a PNG, `required` works, and `strokes` hands you the drawing back to save and draw again.',
        'QR Code draws its `value` as an SVG at the smallest size that holds it, with no library to add, and screenreaders read what it holds.',
        'Image Compare and Angle Slider are each built around a hidden native range input, so the arrow keys move them and screenreaders hear a slider.',
        'Floating Panel is a Dialog moved by its title bar and resized from its corner, with a pointer or the arrow keys. "positionchange" and "sizechange" say when to save where it was left.',
        'Marquee pauses for the pointer and focus, has a button to stop it, and starts out stopped when the user prefers reduced motion.',
        'The showcase has a Recipe app and a Music player, built on Timer, Drawer, Marquee, Sortable List and Floating Panel.',
        "Nothing to change. It's all additions.",
      ],
      additions: [
        {
          title: 'A Recipe theme',
          href: 'showcase/recipe/',
          text: "A recipe app in tomato red on warm paper. The ingredients scale with the servings, each step has a Timer, and the reviews open in a Drawer that's a bottom sheet on a phone.",
        },
        {
          title: 'A Music theme',
          href: 'showcase/music/',
          text: "A late-night music player. Drag the queue into order with a Sortable List, read what's playing in a Marquee, and pop out a mini player that's a Floating Panel.",
        },
      ],
      fixes: [],
      checks: [],
      spotlights: [
        {
          id: 'signatures',
          title: 'Signatures, in a form',
          lede: "There's no native element for a signature. It used to mean a canvas, pointer events for a mouse, a pen and a finger, and a hidden input you filled with the drawing before the form went. A hidden input can't be `required`, though, so checking for a signature, clearing it on reset and disabling it were yours too. Signature Pad is a form control, like the rest of Slab's. Its `value` is the drawing as a PNG data URL, submitted under `name`, and it's empty until something's drawn, so `required`, `disabled`, `readonly` and resetting the form work the way they do on a native input. It can't be signed with a keyboard, which WCAG allows for a signature, so put another way to sign beside it.",
          before: {
            label: '1.4: a canvas and a hidden input',
            lang: 'html',
            code: `<canvas id="pad" width="400" height="150"></canvas>
<input name="signature" type="hidden" />

<script type="module">
  const pad = document.querySelector('#pad');
  const input = document.querySelector('[name="signature"]');
  const context = pad.getContext('2d');

  pad.addEventListener('pointerdown', (event) => {
    pad.setPointerCapture(event.pointerId);
    context.beginPath();
    context.moveTo(event.offsetX, event.offsetY);
  });

  pad.addEventListener('pointermove', (event) => {
    if (!pad.hasPointerCapture(event.pointerId)) return;
    context.lineTo(event.offsetX, event.offsetY);
    context.stroke();
  });

  pad.addEventListener('pointerup', () => {
    input.value = pad.toDataURL();
  });

  // …and a label, required, reset and sharp ink on
  // high-density screens are yours to do.
</script>`,
          },
          after: {
            label: '1.5: a form control',
            lang: 'html',
            code: `<form>
  <slab-signature-pad
    label="Signature"
    name="signature"
    required
  ></slab-signature-pad>

  <button>Sign</button>
</form>`,
          },
          examples: [
            {
              title: 'Save it, draw it again',
              text: "`strokes` is the drawing as points, a list of strokes that are each a list of `{ x, y }`. Keep it as JSON, and set it later to draw the signature again, with `readonly` when it's been given and can't change.",
              code: {
                label: 'index.js',
                lang: 'js',
                code: `const pad = document.querySelector('slab-signature-pad');

pad.addEventListener('change', () => {
  localStorage.setItem('signature', JSON.stringify(pad.strokes));
});

pad.strokes = JSON.parse(localStorage.getItem('signature') ?? '[]');`,
              },
            },
            {
              title: 'Undo',
              text: "Since `strokes` is a list, undoing the last stroke is dropping it. Setting `strokes` updates the form's value too.",
              code: {
                label: 'index.js',
                lang: 'js',
                code: `undo.addEventListener('click', () => {
  pad.strokes = pad.strokes.slice(0, -1);
});`,
              },
            },
            {
              title: 'Another format',
              text: "`toDataURL()` and `toBlob()` work like a native canvas's, for a JPEG or a file to upload. The ink is the pad's `color`, so the image matches what was drawn.",
              code: {
                label: 'index.js',
                lang: 'js',
                code: `pad.toBlob((blob) => {
  fetch('/signatures', { body: blob, method: 'POST' });
}, 'image/jpeg', 0.9);`,
              },
            },
          ],
          href: 'components/signature-pad/',
          more: 'Read about Signature Pad',
        },
      ],
    },
    highlights: [
      {
        component: 'signature-pad',
        title: 'Signature Pad',
        wide: true,
        text: "A pad to sign with a mouse, a pen or a finger. It's a form control whose value is the drawing as a PNG, and `strokes` gives you the points to draw it again.",
      },
      {
        component: 'qr-code',
        title: 'QR Code',
        text: 'A QR code for a phone to scan, drawn as an SVG at the smallest size that holds its `value`, and named for what it holds.',
      },
      {
        component: 'angle-slider',
        title: 'Angle Slider',
        text: 'A dial to pick an angle from, with 0 at the top. It goes around past either end, so 360 is 0 again.',
      },
      {
        component: 'image-compare',
        title: 'Image Compare',
        wide: true,
        text: "Two images laid over each other, with a divider that's dragged, or moved with the arrow keys, to compare before and after.",
      },
      {
        component: 'floating-panel',
        title: 'Floating Panel',
        text: 'A non-modal Dialog that floats over the page like a window, moved by its title bar and resized from its corner, and kept inside the viewport.',
      },
      {
        component: 'marquee',
        title: 'Marquee',
        text: 'Logos or headlines moving across in a seamless loop. It pauses for the pointer and focus, and a button stops it.',
      },
      {
        component: 'image-crop',
        title: 'Image Crop',
        wide: true,
        text: "An image with an area on it to crop to, moved and resized with a pointer or the arrow keys. `toCanvas()` draws what's in it at the image's own resolution.",
      },
    ],
  },
  {
    version: '1.4.0',
    summary:
      'Fifteen new components, from Data Grid to Tour, virtual and lazy-loaded Tables and Trees, a bottom sheet Drawer, and Playwright testers.',
    intro:
      "1.4.0 brings fifteen new components. Data Grid is a Table moved through a cell at a time, with controls in its cells. Autocomplete, Button Group, Scroll Area, Timer, Tour and Highlight fill gaps that took script of your own, the color parts make a color picker of your own, and Format Date, Format Number, Format Bytes and Relative Time write values in the reader's language. Big lists got easier too: Table, Data Grid and Tree render thousands of rows with `virtual`, Tables and Data Grids load more rows as they're scrolled, and Tree Items load their children when they're expanded. Drawer works as a bottom sheet, popups line up with `align` and `offset`, and testers for Playwright pick an Option or a day in one line. It's a minor release, but check Calendars in languages whose weeks don't start on Sunday.",
    tldr: {
      points: [
        'Fifteen new components, each headless, with its keyboard, ARIA and form support done.',
        'Data Grid is a Table moved through a cell at a time with the arrow keys, whose cells can hold buttons, check boxes and text fields.',
        "Table and Data Grid columns resize, by dragging or with the keyboard, and Tree Items reorder and load their children when they're expanded.",
        'Table, Data Grid and Tree take `virtual` for thousands of rows, and Listbox, Combobox, Table and Data Grid dispatch "loadmore" as their end is scrolled to.',
        'Drawer can be swiped closed and rest at snap points, as a bottom sheet.',
        'Slab ships testers for Playwright that pick an Option, a Menu Item, a day or a Tree Item the way a user would, and never reach your app.',
        "Calendar starts its weeks on its language's first day, and shows other calendar systems with `calendar`.",
        'Every anchored popup takes `align` and `offset`.',
        'Check your Calendars: in a language whose week starts on Monday or Saturday, so do they. Set `week-start="0"` to keep Sunday.',
      ],
      additions: [
        {
          title: 'Resizable columns',
          href: 'components/table/',
          text: 'A `resizable` Column Header ends with a resizer, dragged or moved with the arrow keys, between `min-width` and `max-width`. Screenreaders hear it as a slider, and "resizeend" says when to save the new `width`.',
        },
        {
          title: 'Thousands of rows',
          href: 'components/table/',
          text: 'Table, Data Grid and Tree take `virtual`, as Listbox and Combobox do, and lay out only the rows near view while screenreaders still count every one. A Tree with thousands of items also mounts many times faster.',
        },
        {
          title: 'Load more as you scroll',
          href: 'components/listbox/',
          text: 'Listbox, Combobox, Table and Data Grid dispatch "loadmore" as their end nears. Set `busy` while you fetch, and the new `loading` slot shows. Combobox also dispatches "search" with its new `query`, for Options from a server.',
        },
        {
          title: 'Reorder a Tree',
          href: 'components/tree/',
          text: 'A `reorderable` Tree moves Tree Items before, after or inside another, by dragging or with Control or Command, Shift and an arrow key, and dispatches "move". An `expandable` Tree Item dispatches "toggle" as it opens, so its children can load then.',
        },
        {
          title: 'Bottom sheets',
          href: 'components/drawer/',
          text: 'Set `swipe-direction` and a Drawer is swiped closed, with "cancel" still able to keep it open. Add `snap-points`, such as "10rem 0.5 1", for it to rest partway open.',
        },
        {
          title: 'Weeks and calendars',
          href: 'components/calendar/',
          text: 'Calendar starts its weeks on its language\'s first day, from `Intl.Locale`, and `calendar` shows "hebrew", "islamic-umalqura", "persian" or "japanese" months while `value` stays a Gregorian date. The date pickers pass both on.',
        },
        {
          title: 'Align popups',
          href: 'components/popover/',
          text: "Popover, Menu, Select, Combobox, Tooltip, Hover Card and the date pickers take `align`, to line up with their anchor's start, center or end, and `offset`, to sit farther from it. The date pickers also take `placement`.",
        },
        {
          title: 'Icons in built-in buttons',
          href: 'components/carousel/',
          text: "Buttons that show Slab's own text can take an icon in its place. That's Alert's dismiss, Carousel's, Calendar's and Pagination's previous and next, the date pickers' buttons, Password Field's and Search Field's, and Tour's. Slot an SVG into `next-icon` and the like, and the button is still named by its `*-label`.",
        },
        {
          title: 'A starter kit',
          href: 'starter-kit/',
          text: 'The styled examples these docs use are a download now, as a zip or one CSS file, with a theme builder to make them yours first.',
        },
        {
          title: 'Scripted examples in each framework',
          href: 'components/combobox/',
          text: 'Examples that need a script, such as a Combobox that searches or a board of Drop Zones, show it in React, Lit, Vue, Svelte and Ember, not only plain HTML.',
        },
      ],
      fixesTitle: 'Fixes',
      fixesLede: "A line each, and the components it's in.",
      fixes: [
        {
          title: 'Dialogs',
          fixes: [
            {
              text: '`close()` sets `open` to `false` right away, so `show()` or `showModal()` right after it opens it again, as a native `<dialog>` does, and "toggle" comes before "close".',
              components: [
                'dialog',
                'alert-dialog',
                'drawer',
                'command-palette',
              ],
            },
          ],
        },
        {
          title: 'Popups',
          fixes: [
            {
              text: "In a right-to-left page, Combobox's listbox and the date pickers' calendars line up with the field's right edge, where its text starts, and they flip to the other edge rather than run off the screen.",
              components: [
                'combobox',
                'date-picker',
                'date-range-picker',
                'date-time-picker',
              ],
            },
          ],
        },
        {
          title: 'Tree',
          fixes: [
            {
              text: "A Tree Item's name no longer includes what's in its other slots, or the comments a framework's template leaves.",
              components: ['tree'],
            },
          ],
        },
      ],
      checksLede:
        "One default changed, and it can change what your Calendars show. It's small, so 1.4.0 stays a minor release, but check it before you upgrade.",
      checks: [
        {
          title: "Calendar's first day of the week",
          lang: 'html',
          text: 'A Calendar with no `week-start` used to start its weeks on Sunday in every language. Now it starts them on its language\'s first day, such as Monday in "en-GB" and "de", and a "fa" Calendar shows Persian months. Set `week-start="0"` to keep Sunday, on Calendar or a date picker.',
          before: '<slab-calendar></slab-calendar>',
          after: '<slab-calendar week-start="0"></slab-calendar>',
        },
      ],
      spotlights: [
        {
          id: 'testers',
          title: 'Test it the way a user would',
          lede: "Most of Slab is one step from Playwright, whose `getByRole()` reaches through shadow roots. A few take several, like opening a Select and finding its Option, a Menu Item two submenus deep, or a day months away in a Calendar. Slab now ships a tester for each, at `slab-elements/testing/playwright.js`, that does those steps with clicks, or with only the keyboard. They change when Slab does, so your tests don't, and nothing in Slab imports them, so they never reach your app's bundle.",
          before: {
            label: '1.3: open it, page to the month, click the day',
            lang: 'ts',
            code: `const due = page.locator('slab-date-picker');
const choose = { name: 'Choose date' };
const next = { name: 'Next month' };
const day = { name: 'Monday, October 12, 2026' };

await due.getByRole('button', choose).click();

const october = due.getByRole('grid', {
  name: 'October 2026',
});

while (!(await october.isVisible())) {
  await due.getByRole('button', next).click();
}

await october.getByRole('gridcell', day).click();`,
          },
          after: {
            label: '1.4: pick the day',
            lang: 'ts',
            code: `import { DatePickerTester } from
  'slab-elements/testing/playwright.js';

const due = new DatePickerTester(
  page.locator('slab-date-picker'),
);

await due.selectDate('2026-10-12');`,
          },
          examples: [
            {
              title: 'With the keyboard',
              text: 'Testers click by default. With `interaction: "keyboard"` they use only the keys a user would, like the arrows to move, Enter to choose and Escape to close. Run a test both ways to know both work.',
              code: {
                label: 'order.test.ts',
                lang: 'ts',
                code: `const fruit = new SelectTester(page.locator('slab-select'), {
  interaction: 'keyboard',
});

await fruit.selectOption('Banana');`,
              },
            },
            {
              title: 'Through submenus',
              text: "A Menu Item is named by its path from the top, and the tester opens each submenu on the way. Tree Items are too, with what's on the way expanded.",
              code: {
                label: 'actions.test.ts',
                lang: 'ts',
                code: `const actions = new MenuTester(page.locator('slab-menu'));

await actions.clickItem('Share', 'Email');

const files = new TreeTester(page.locator('slab-tree'));

await files.select('Documents', 'Taxes');`,
              },
            },
          ],
          href: 'testing/',
          more: 'Read Test with Playwright',
        },
      ],
    },
    highlights: [
      {
        component: 'data-grid',
        title: 'Data Grid',
        wide: true,
        text: "A Table that's an APG data grid. Tab reaches it once, the arrow keys move a cell at a time, and Enter moves into a cell's controls. It sorts, selects and resizes as Table does.",
      },
      {
        component: 'autocomplete',
        title: 'Autocomplete',
        text: 'A search input over a Listbox that stays in view, filtering its Options as the user types, such as a labels picker in a Popover.',
      },
      {
        component: 'button-group',
        title: 'Button Group',
        text: 'A group of buttons that belong together, each still a Tab stop. With a Menu, it makes a split button.',
      },
      {
        component: 'scroll-area',
        title: 'Scroll Area',
        text: "A region that scrolls natively, with scrollbars that are parts you style rather than the browser's.",
      },
      {
        component: 'timer',
        title: 'Timer',
        text: 'A stopwatch or a countdown, controlled like a `<video>` with `play()`, `pause()` and `currentTime`, that keeps time from the clock.',
      },
      {
        component: 'tour',
        title: 'Tour',
        text: 'A guided walk through a page, a step at a time, each in a non-modal dialog beside the element it points to.',
      },
      {
        component: 'highlight',
        title: 'Highlight',
        text: "Marks each match of `query` in a native `<mark>`, ignoring case and accents as a browser's find bar does.",
      },
      {
        component: 'color-area',
        title: 'Color Area',
        text: "Color Picker's saturation and brightness square, on its own, for a picker of your own.",
      },
      {
        component: 'color-slider',
        title: 'Color Slider',
        text: 'Changes one channel of a color, like its hue, saturation, brightness or alpha.',
      },
      {
        component: 'color-wheel',
        title: 'Color Wheel',
        text: 'Picks a hue around a ring, and hands it to the other parts on "input".',
      },
      {
        component: 'color-swatch-picker',
        title: 'Color Swatch Picker',
        text: 'Picks a color from `swatches`, a form control like the other color parts.',
      },
      {
        component: 'format-date',
        title: 'Format Date',
        text: "A date or time in the reader's language, with `Intl.DateTimeFormat`, in a `<time>`.",
      },
      {
        component: 'relative-time',
        title: 'Relative Time',
        text: 'How long ago or from now a date is, such as "3 minutes ago", kept current while it\'s on the page.',
      },
      {
        component: 'format-number',
        title: 'Format Number',
        text: 'A currency, a percent, a unit or a compact number, with `Intl.NumberFormat`, in a `<data>`.',
      },
      {
        component: 'format-bytes',
        title: 'Format Bytes',
        text: 'A file size or a data rate in the unit that reads best, such as "1.5 MB".',
      },
    ],
  },
  {
    version: '1.3.0',
    summary:
      'Date Time Picker, drag and drop beyond reordering with Draggable and Drop Zone, Sortable Lists that trade items, and smaller bundles.',
    intro:
      "1.3.0 brings drag and drop beyond reordering, and a picker for a date and a time. Date Time Picker opens a Calendar and a time input from a Date Time Field, so a day and then a time can be picked in one go. Draggable and Drop Zone drag something onto a place that takes it, such as a card from one column of a board to the next, with a mouse, a finger or the keyboard, and dispatch the drag events native drag and drop does however the drag is made. Sortable Lists with the same `group` trade items, each element now ships only its own English strings, and the docs' search finds every row of every API table. It's a minor release, so nothing needs changing.",
    tldr: {
      points: [
        'Date Time Picker is Date Time Field with a button that opens a Calendar and a time input, and stays open after a day is picked so a time can follow.',
        'Draggable and Drop Zone drag something onto a place that takes it, by its handle with a mouse or a finger, or with Space, Enter and the arrow keys.',
        'However the drag is made, they dispatch "dragstart", "dragenter", "dragover", "dragleave", "drop" and "dragend" as `DragEvent`s with a `DataTransfer`, so one "drop" listener covers them all.',
        'A Drop Zone takes what matches its `accept`, native drags from other windows too, and has `:state(droppable)` and `:state(over)` to show where things can go.',
        'Sortable Lists with the same `group` trade items, by dragging or with Left Arrow and Right Arrow, and both lists dispatch "change".',
        "Each element bundles only its own English strings rather than every element's, which takes up to about 1 KB, gzipped, off an app.",
        "The docs' search finds every attribute, property, method, event, slot, part and state, and the release notes.",
        "Nothing to change: it's additions and a fix to Table's types.",
      ],
      additions: [
        {
          title: 'Sortable List groups',
          href: 'components/sortable-list/',
          text: 'Give Sortable Lists the same `group` and an item dragged over another list moves there, landing where the pointer is. Left Arrow and Right Arrow move a picked up item to the previous or next list, and screenreaders hear "Walls moved to Done, position 1 of 2".',
        },
        {
          title: 'Native drags, from anywhere',
          href: 'components/draggable/',
          text: 'Drop Zones take native drags from outside Slab, such as a link or some text from another window, by the same `accept`, so the same "drop" listener handles them. Files are still for File Drop.',
        },
        {
          title: 'Smaller bundles',
          href: 'get-started/#size',
          text: "Every element used to bundle every element's English strings. Now each has only its own, which takes up to about 1 KB, gzipped, off an app, however many elements it imports. `registerStrings()` and the `Strings` type are unchanged.",
        },
        {
          title: 'Search the API',
          href: 'components/',
          text: 'Ctrl+K, Command+K or "/" opens the search, which now finds each attribute, property, method, event, slot, part and state, such as `showModal()` or `:state(open)`, beside its element, and each release.',
        },
      ],
      fixesTitle: 'Fixes',
      fixesLede: "A line each, and the components it's in.",
      fixes: [
        {
          title: 'Types',
          fixes: [
            {
              text: "Table Row's published types declare `TableRowSelection` again, so a project that type-checks with `skipLibCheck: false` no longer fails in `table.row.class.d.ts`.",
              components: ['table'],
            },
          ],
        },
      ],
      checks: [],
      spotlights: [
        {
          id: 'drag-and-drop',
          title: "Drag and drop, however it's done",
          lede: 'Native drag and drop is a `draggable` attribute and a few events. It does nothing for the keyboard or screenreaders, its support on touch screens varies, and Firefox won\'t start a drag from a `<button>`. Draggable and Drop Zone keep the native events and make the rest work. A Draggable is dragged by its handle with a mouse or a finger, or picked up with Space or Enter and moved with the arrow keys, and every way of dragging dispatches the same `DragEvent`s, with a `DataTransfer` you fill in "dragstart" and read in "drop". Neither element moves anything, as native drag and drop doesn\'t, so what a drop means stays yours.',
          before: {
            label: '1.2: native drag and drop, with no keyboard',
            lang: 'html',
            code: `<div draggable="true" id="footings">Footings</div>
<div id="done">Done</div>

<script type="module">
  const card = document.querySelector('#footings');
  const done = document.querySelector('#done');

  card.addEventListener('dragstart', (event) => {
    event.dataTransfer.setData('application/x-task', card.id);
  });

  done.addEventListener('dragover', (event) => event.preventDefault());

  done.addEventListener('drop', (event) => {
    const id = event.dataTransfer.getData('application/x-task');
    done.append(document.getElementById(id));
  });

  // …and a keyboard and screenreaders are yours to do.
</script>`,
          },
          after: {
            label: '1.3: the same events, from every way of dragging',
            lang: 'html',
            code: `<slab-draggable id="footings" label="Footings">Footings</slab-draggable>
<slab-drop-zone accept="application/x-task" label="Done"></slab-drop-zone>

<script type="module">
  const card = document.querySelector('#footings');
  const done = document.querySelector('slab-drop-zone');

  card.addEventListener('dragstart', (event) => {
    event.dataTransfer.setData('application/x-task', card.id);
  });

  done.addEventListener('drop', (event) => {
    const id = event.dataTransfer.getData('application/x-task');
    done.append(document.getElementById(id));
  });
</script>`,
          },
          examples: [
            {
              title: 'Lists that trade items',
              wide: true,
              text: 'Sortable Lists with the same `group` move items between them by themselves, and still put them in order. With the keyboard, Left Arrow and Right Arrow change lists.',
              example: `<div style="display: grid; gap: 1rem; grid-template-columns: repeat(auto-fit, minmax(10rem, 1fr))">
  <slab-styled-sortable-list group="pours" label="This week" style="min-block-size: 8rem">
    <slab-styled-sortable-list-item label="Footings">Footings</slab-styled-sortable-list-item>
    <slab-styled-sortable-list-item label="Walls">Walls</slab-styled-sortable-list-item>
  </slab-styled-sortable-list>
  <slab-styled-sortable-list group="pours" label="Next week" style="min-block-size: 8rem">
    <slab-styled-sortable-list-item label="Driveway">Driveway</slab-styled-sortable-list-item>
  </slab-styled-sortable-list>
</div>`,
            },
            {
              title: 'Only what fits',
              text: "A Drop Zone takes a drop only of what matches its `accept`, and of anything when it's unset. While something it takes is dragged, it's `:state(droppable)`, so the places it can go stand out, and `:state(over)` while it's over it.",
              code: {
                label: 'index.html',
                lang: 'html',
                code: `<slab-drop-zone accept="application/x-task, text/uri-list" label="Archive">
</slab-drop-zone>

<style>
  slab-drop-zone:state(droppable) {
    outline: 2px dashed;
  }

  slab-drop-zone:state(over) {
    background: lightyellow;
  }
</style>`,
              },
            },
            {
              title: 'Was it dropped?',
              text: 'Each Drop Zone\'s `drop-effect`, "move" to start, becomes the drag\'s `dropEffect`, so "dragend" says what happened, and "none" means it wasn\'t dropped at all, or was canceled with Escape.',
              code: {
                label: 'index.js',
                lang: 'js',
                code: `card.addEventListener('dragend', (event) => {
  if (event.dataTransfer.dropEffect === 'none') {
    console.log('Footings stayed where it was.');
  }
});`,
              },
            },
          ],
          href: 'components/draggable/',
          more: 'Read about Draggable and Drop Zone',
        },
      ],
    },
    highlights: [
      {
        component: 'date-time-picker',
        title: 'Date Time Picker',
        wide: true,
        text: 'Date Time Field, with a button that opens a Calendar and a native time input in a popover. Picking a day keeps the time and the picker open, so a time can follow, and `months`, `week-start` and `isDateUnavailable` work as on Date Picker.',
      },
      {
        component: 'draggable',
        title: 'Draggable and Drop Zone',
        wide: true,
        text: 'A Draggable is dragged by its handle, with a mouse, a finger or the keyboard, onto a Drop Zone that takes what matches its `accept`. Both dispatch native drag events, and what a drop means is up to the page, which here moves the card to the column.',
      },
    ],
  },
  {
    version: '1.2.0',
    summary:
      'Date Time Field with time zones, row selection in Table, currency and unit formats in Number, unavailable days in Calendar, and class-only imports.',
    intro:
      "1.2.0 brings a new component, Date Time Field, for a date and time in a time zone the person can pick. Three features that used to take script of your own come with it. Tables select rows, with a check box in each and one for them all. Number shows money, percents and units, and reads them back as numbers. Calendar keeps weekends and booked days from being picked, shows more than one month, and Date Picker and Date Range Picker pass both on. Every element can now be imported without registering it, and the docs open any example in StackBlitz. It's a minor release, so nothing needs changing.",
    tldr: {
      points: [
        'Date Time Field is a native `datetime-local` input with a select of time zones beside it, and submits both.',
        'Table selects rows: `selectable` for one, `multiple` for more, a check box in each row, and "change" with `selectedRows`.',
        'Number takes `format-options`, `Intl.NumberFormat`\'s options, and shows "$1,234.50", "15%" or "40 km/h" while `value` stays a number.',
        "Calendar's `isDateUnavailable` keeps days such as weekends from being picked, and `months` shows several side by side.",
        'Date Picker and Date Range Picker pass `months` and `isDateUnavailable` to their Calendar.',
        '`slab-elements/<name>.class.js` exports an element without registering it, for tags of your own, scoped registries, or two versions of Slab on one page.',
        'Every example opens in StackBlitz, Get started has an import map for a page with no build step, and a new guide animates opening and closing.',
        "Nothing to change: it's all additions, and styles that select Calendar's parts work as before.",
      ],
      additions: [
        {
          title: 'Selecting rows',
          href: 'components/table/#selecting-rows',
          text: 'A `selectable` or `multiple` Table starts each body row with a native check box, named "Select" and the row\'s header. With `multiple`, the head row selects them all, and Shift with a click selects a range.',
        },
        {
          title: 'Currency, percent and unit',
          href: 'components/number/#currency-percent-and-unit',
          text: 'Number formats its value with `format-options` in the language of the nearest `lang`, and reads what\'s typed back. Text that isn\'t a number is `badInput`, "Enter a number."',
        },
        {
          title: 'Unavailable days',
          href: 'components/calendar/#unavailable-dates',
          text: "`isDateUnavailable` is a function of a day that returns `true` for one that can't be picked. It can still be focused, it's `aria-disabled` and `::part(unavailable)`, and a range can't span it.",
        },
        {
          title: 'More than one month',
          href: 'components/calendar/#more-than-one-month',
          text: '`months` shows that many months side by side, each with its own grid and `::part(month-heading)`, laid out with `::part(months)` and `::part(month)`.',
        },
        {
          title: 'In the pickers',
          href: 'components/date-range-picker/',
          text: 'Date Picker and Date Range Picker take `months` and `isDateUnavailable` and pass them to their Calendar, and export its new parts.',
        },
        {
          title: 'Class-only imports',
          href: 'get-started/#register',
          text: 'Every element has a class module beside its registering one, such as `slab-elements/tabs.class.js`. It exports the same class and registers nothing, not even its parts, so the tag names and the registry are yours. Import from it to subclass, too.',
        },
        {
          title: 'Open in StackBlitz',
          href: 'components/date-time-field/',
          text: 'Each component page opens its example, styled or as it ships, in StackBlitz, to change it and watch it run.',
        },
        {
          title: 'No build step',
          href: 'get-started/#cdn',
          text: 'Get started has an import map that loads Slab and Lit from a CDN, so the same imports work in a plain HTML file.',
        },
        {
          title: 'Animate opening and closing',
          href: 'animation/',
          text: 'A new guide animates popovers, dialogs, disclosures and toasts on their `open` state, closing as well as opening, and keeps it gentle for someone who asks for less motion.',
        },
      ],
      fixes: [],
      checks: [],
      spotlights: [
        {
          id: 'row-selection',
          title: 'Rows you can select',
          lede: 'Until now, a Table that selected rows was a Checkbox in each, a name for every one, and a select-all kept in step by hand. Now it\'s an attribute. `selectable` allows one row, and `multiple` more than one, as on Grid List. Each check box is named by its row\'s header, so a screenreader hears "Select Garage" rather than a column of "checkbox, not checked". It\'s still a table, read rather than moved through with the arrow keys, so text in it can be selected and links in it work as they do.',
          before: {
            label: '1.1: a Checkbox in each row, kept in step by hand',
            lang: 'js',
            code: `const table = document.querySelector('slab-table');
const all = table.querySelector('slab-table-head slab-checkbox');
const boxes = [...table.querySelectorAll('slab-table-body slab-checkbox')];

const sync = () => {
  const checked = boxes.filter((box) => box.checked).length;

  all.checked = checked === boxes.length;
  all.indeterminate = checked > 0 && checked < boxes.length;
};

all.addEventListener('change', () => {
  for (const box of boxes) {
    box.checked = all.checked;
  }

  sync();
});

for (const box of boxes) {
  box.addEventListener('change', sync);
}`,
          },
          after: {
            label: '1.2: markup',
            lang: 'html',
            code: `<slab-table aria-label="Pours" multiple>
  <slab-table-head>…</slab-table-head>
  <slab-table-body>
    <slab-table-row selected>…</slab-table-row>
    <slab-table-row>…</slab-table-row>
    <slab-table-row disabled>…</slab-table-row>
  </slab-table-body>
</slab-table>`,
          },
          examples: [
            {
              title: 'Select a few, or all',
              wide: true,
              text: 'Check a row, or the head row for every one. Check one and Shift-click another to select the rows between. The poured slab is `disabled`, so selecting every row leaves it out.',
              example: `<slab-styled-table aria-label="Pours" multiple>
  <slab-styled-table-head>
    <slab-styled-table-row>
      <slab-styled-table-column-header>Slab</slab-styled-table-column-header>
      <slab-styled-table-column-header>Yards</slab-styled-table-column-header>
      <slab-styled-table-column-header>Crew</slab-styled-table-column-header>
    </slab-styled-table-row>
  </slab-styled-table-head>
  <slab-styled-table-body>
    <slab-styled-table-row selected>
      <slab-styled-table-cell row-header>Garage</slab-styled-table-cell>
      <slab-styled-table-cell>18</slab-styled-table-cell>
      <slab-styled-table-cell>North</slab-styled-table-cell>
    </slab-styled-table-row>
    <slab-styled-table-row>
      <slab-styled-table-cell row-header>Driveway</slab-styled-table-cell>
      <slab-styled-table-cell>12</slab-styled-table-cell>
      <slab-styled-table-cell>North</slab-styled-table-cell>
    </slab-styled-table-row>
    <slab-styled-table-row>
      <slab-styled-table-cell row-header>Patio</slab-styled-table-cell>
      <slab-styled-table-cell>8</slab-styled-table-cell>
      <slab-styled-table-cell>South</slab-styled-table-cell>
    </slab-styled-table-row>
    <slab-styled-table-row disabled>
      <slab-styled-table-cell row-header>Footings</slab-styled-table-cell>
      <slab-styled-table-cell>6</slab-styled-table-cell>
      <slab-styled-table-cell>Poured</slab-styled-table-cell>
    </slab-styled-table-row>
  </slab-styled-table-body>
</slab-styled-table>`,
            },
            {
              title: 'One at a time',
              text: "`selectable` without `multiple` allows one row. Checking another unchecks the first, and there's no select-all.",
              example: `<slab-styled-table aria-label="Crews" selectable>
  <slab-styled-table-head>
    <slab-styled-table-row>
      <slab-styled-table-column-header>Crew</slab-styled-table-column-header>
      <slab-styled-table-column-header>Lead</slab-styled-table-column-header>
    </slab-styled-table-row>
  </slab-styled-table-head>
  <slab-styled-table-body>
    <slab-styled-table-row>
      <slab-styled-table-cell row-header>North</slab-styled-table-cell>
      <slab-styled-table-cell>Sam</slab-styled-table-cell>
    </slab-styled-table-row>
    <slab-styled-table-row>
      <slab-styled-table-cell row-header>South</slab-styled-table-cell>
      <slab-styled-table-cell>Ana</slab-styled-table-cell>
    </slab-styled-table-row>
  </slab-styled-table-body>
</slab-styled-table>`,
            },
            {
              title: 'What was picked',
              text: 'The Table dispatches "change" when the user changes the selection. `selectedRows` are the selected body rows, in order, and `selectedRow` is the first.',
              code: {
                label: 'index.js',
                lang: 'js',
                code: `const table = document.querySelector('slab-table');

table.addEventListener('change', () => {
  const slabs = table.selectedRows.map(
    (row) => row.querySelector('[row-header]').textContent,
  );

  console.log(slabs); // ["Garage", "Patio"]
});`,
              },
            },
          ],
          href: 'components/table/#selecting-rows',
          more: 'Read about selecting rows',
        },
        {
          id: 'number-formats',
          title: 'Money, percents and units',
          lede: 'A native number input can\'t show a currency symbol or a unit, so a price was a Text Field and a parser of your own, with stepping, `min` and `max` left to you. Now Number takes `format-options`, the options `Intl.NumberFormat` takes, and shows its value formatted in the page\'s language. It reads what\'s typed back, so "$1,234.50", "1234.5" and "1,234.5" are all 1234.5. `value` and what the form submits stay a plain number, and `min`, `max`, `step` and their validity are a number input\'s own.',
          before: {
            label: '1.1: a Text Field and a parser',
            lang: 'js',
            code: `const field = document.querySelector('slab-text-field');

const format = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
});

field.addEventListener('change', () => {
  const value = Number(field.value.replace(/[^\\d.-]/g, ''));

  field.value = Number.isNaN(value) ? '' : format.format(value);
});

// …and min, max, step, the arrow keys and a number
// for the form are yours to do too.`,
          },
          after: {
            label: '1.2: markup',
            lang: 'html',
            code: `<slab-number
  format-options='{"style":"currency","currency":"USD"}'
  label="Price per yard"
  min="0"
  name="price"
  step="0.01"
  value="165"
></slab-number>`,
          },
          examples: [
            {
              title: 'Currency',
              text: 'Type "1234.5" or "$1,234.50" and leave the field, and it shows "$1,234.50". The arrow keys step by a cent.',
              example: `<slab-styled-number
  format-options='{"style":"currency","currency":"USD"}'
  label="Price per yard"
  min="0"
  step="0.01"
  value="165"
></slab-styled-number>`,
            },
            {
              title: 'Percent',
              text: "A percent's value is a fraction, as `Intl` formats one, so this field's `value` is 0.15. It steps by 1% unless `step` says otherwise.",
              example: `<slab-styled-number
  format-options='{"style":"percent"}'
  label="Overage"
  max="1"
  min="0"
  value="0.15"
></slab-styled-number>`,
            },
            {
              title: 'Units',
              text: 'Any unit `Intl` knows, short or spelled out, such as yards or kilometers per hour.',
              example: `<slab-styled-number
  format-options='{"style":"unit","unit":"kilometer-per-hour"}'
  label="Truck speed limit"
  min="0"
  value="40"
></slab-styled-number>`,
            },
            {
              title: 'In your language',
              text: 'The format follows the nearest `lang`, so in German this is "1.234,50 €", and "1.234,5" is read back as 1234.5.',
              example: `<div lang="de">
  <slab-styled-number
    format-options='{"style":"currency","currency":"EUR"}'
    label="Preis"
    min="0"
    step="0.01"
    value="1234.5"
  ></slab-styled-number>
</div>`,
            },
          ],
          href: 'components/number/#currency-percent-and-unit',
          more: 'Read about formats in Number',
        },
        {
          id: 'calendar-days',
          title: "Calendars that know what's booked",
          lede: "`min` and `max` kept days out of reach, but only at the ends. A weekend or a day that's already booked could be picked, and the best you could do was undo it on \"change\". Now `isDateUnavailable` says which days can't be picked. They can still be focused, so the arrow keys move across them as across any other, and they're `aria-disabled` for screenreaders. With `range`, a range can't span one. And `months` shows more than one month, for a range that runs across two. Date Picker and Date Range Picker take both too.",
          before: {
            label: '1.1: undo it after it was picked',
            lang: 'js',
            code: `const calendar = document.querySelector('slab-calendar');

calendar.addEventListener('change', () => {
  const day = new Date(calendar.value).getUTCDay();

  if (day === 0 || day === 6) {
    // It was picked, and shown as picked. Now take it back,
    // and tell the user why.
    calendar.value = '';
  }
});`,
          },
          after: {
            label: '1.2: say which days are unavailable',
            lang: 'html',
            code: `<slab-calendar months="2" range></slab-calendar>

<script type="module">
  const booked = new Set(['2026-12-09', '2026-12-10']);

  document.querySelector('slab-calendar').isDateUnavailable = (date) => {
    const day = new Date(date).getUTCDay();
    return day === 0 || day === 6 || booked.has(date);
  };
</script>`,
          },
          examples: [
            {
              title: 'Two months, weekdays only',
              wide: true,
              text: "The snippet above, live. Weekends and the two booked days can't be picked, and once a range is started, it can't run past a booked day.",
              example: `<slab-styled-calendar
  data-unavailable="weekends 2026-12-09 2026-12-10"
  months="2"
  range
  value="2026-12-14/2026-12-18"
></slab-styled-calendar>`,
              code: {
                label: 'index.html',
                lang: 'html',
                code: `<slab-calendar
  months="2"
  range
  value="2026-12-14/2026-12-18"
></slab-calendar>

<script type="module">
  const booked = new Set(['2026-12-09', '2026-12-10']);

  document.querySelector('slab-calendar').isDateUnavailable = (date) => {
    const day = new Date(date).getUTCDay();
    return day === 0 || day === 6 || booked.has(date);
  };
</script>`,
              },
            },
            {
              title: 'In a picker',
              text: 'Date Picker and Date Range Picker pass `months` and `isDateUnavailable` to their Calendar. Open this one, and weekends are out.',
              example: `<slab-styled-date-range-picker
  data-unavailable="weekends"
  end-label="Latest"
  label="Pour window"
  months="2"
  start-label="Earliest"
></slab-styled-date-range-picker>`,
              code: {
                label: 'index.html',
                lang: 'html',
                code: `<slab-date-range-picker
  end-label="Latest"
  label="Pour window"
  months="2"
  start-label="Earliest"
></slab-date-range-picker>

<script type="module">
  const weekend = (date) => [0, 6].includes(new Date(date).getUTCDay());

  document.querySelector('slab-date-range-picker').isDateUnavailable = weekend;
</script>`,
              },
            },
            {
              title: 'Laying out the months',
              text: 'Each month has its own grid in `::part(month)`, inside `::part(months)`, so they can sit side by side, wrap, or stack. Unavailable days are `::part(unavailable)`.',
              code: {
                label: 'index.css',
                lang: 'css',
                code: `slab-calendar::part(months) {
  display: flex;
  flex-wrap: wrap;
  gap: 1.5rem;
}

slab-calendar::part(unavailable) {
  text-decoration: line-through;
}`,
              },
            },
          ],
          href: 'components/calendar/#unavailable-dates',
          more: 'Read about unavailable days and months',
        },
      ],
    },
    highlights: [
      {
        component: 'date-time-field',
        title: 'Date Time Field',
        wide: true,
        text: "A native `datetime-local` input, with a select of time zones beside it, each with its offset at the value's date. `value` stays the input's wall-clock time, the time zone is submitted under `time-zone-name`, and `valueAsDate` is the moment they make together.",
      },
    ],
  },
  {
    version: '1.1.0',
    summary:
      'Validation errors from markup, more of the native form, field and popup APIs, and Ember types.',
    intro:
      "1.1.0 is the first release since 1.0, and the big one is validation errors. Every form control can now show one from markup, in your own words, with no script. It fills in more of the platform too. Form controls have the defaults and labels a native input has, and popups and fields gain the methods their native elements have. It's a minor release, so nothing needs changing, unless you worked around one of its fixes.",
    tldr: {
      points: [
        '`custom-validity` and a `validity-message` slot show a validation error, in your own words, from markup.',
        'Form controls have `defaultValue` or `defaultChecked` where a native input does, every one has `labels`, and an outside `<label>` works as it does for a native one.',
        '`toggle(force)`, `showPicker()`, `stepUp()` and `setRangeText()` are on the components whose native elements have them.',
        'Ember templates are type-checked with Glint, and every component page shows its usage in Ember.',
        'Nothing to change: the additions add to what you have, and the fixes make outside labels and a cancelled "invalid" work as they do natively.',
      ],
      additions: [
        {
          title: 'Errors from markup',
          href: 'components/form/#validation',
          text: '`custom-validity` is `setCustomValidity()` as an attribute. The control is invalid with that message, shown right away, for errors you already know about, such as ones from a server.',
        },
        {
          title: 'Your own words',
          href: 'components/form/#your-own-words',
          text: 'Content in the `validity-message` slot shows in place of the message while the control is invalid, for wording of your own, a translation or a link.',
        },
        {
          title: 'Default values',
          href: 'components/form/#resetting',
          text: "Form controls have `defaultValue`, Checkbox, Switch and Radio have `defaultChecked`, and Option has `defaultSelected`, as native inputs and options do. That's what a form resets to. Range Slider and Date Range Field have `defaultStartValue` and `defaultEndValue`.",
        },
        {
          title: 'Labels',
          href: 'components/form/#labels',
          text: 'Every form control has a read-only `labels`, the `<label>` elements associated with it, from `ElementInternals`.',
        },
        {
          title: 'toggle(force)',
          href: 'components/menu/',
          text: 'Menu, Context Menu, Select, Combobox, Tooltip and Hover Card have `toggle(force?)`, as Popover does, like a native `togglePopover()`.',
        },
        {
          title: 'showPicker()',
          href: 'components/select/',
          text: 'Select and Combobox open from `showPicker()`, as Date Picker does, and throw as a native select does outside a user gesture.',
        },
        {
          title: 'Stepping a slider',
          href: 'components/slider/',
          text: 'Slider and Range Slider have `stepUp()` and `stepDown()`, as a native range input does.',
        },
        {
          title: 'Selecting text',
          href: 'components/text-field/',
          text: 'Text Field, Textarea, Search Field and Password Field have `selectionStart`, `selectionEnd`, `selectionDirection` and `setRangeText()`, as a native input does.',
        },
        {
          title: 'Ember',
          href: 'get-started/#typescript',
          text: "Import `slab-elements/ember.js` once, and Glint checks each tag's attributes by their HTML names. Every component page shows its usage in Ember too.",
        },
      ],
      fixesTitle: 'Fixes',
      fixesLede: "A line each, and the components it's in.",
      fixes: [
        {
          title: 'Labels',
          fixes: [
            {
              text: 'Clicking an outside `<label>` toggles a Checkbox or Switch, opens File Drop, and focuses every other control, as it does for a native one.',
              components: [
                'checkbox',
                'switch',
                'file-drop',
                'select',
                'listbox',
                'radio-group',
                'checkbox-group',
                'rating',
              ],
            },
          ],
        },
        {
          title: 'Validation',
          fixes: [
            {
              text: 'Cancelling "invalid" keeps the validity message unshown, on a blur, a submit and `reportValidity()`, as on a native control.',
              components: ['form'],
            },
            {
              text: "A `setCustomValidity()` message on a control that isn't required stays until it's cleared.",
              components: [
                'checkbox',
                'checkbox-group',
                'combobox',
                'listbox',
                'radio-group',
                'rating',
                'select',
                'switch',
              ],
            },
          ],
        },
      ],
      checks: [],
      spotlights: [
        {
          id: 'validation-errors',
          title: 'Validation errors, your way',
          lede: "1.0 gave every form control the native validation API, `setCustomValidity()`, `reportValidity()` and `validationMessage`, with `required` and `pattern` where a native control has them, and the browser's own wording. All of that still works. But rewording an error, or showing one from your server, took script. Now it's markup. There's a `validity-message` slot for your own words, and a `custom-validity` attribute for an error you already know about. They work on every form control, in every framework, and the message is still the control's accessible description.",
          before: {
            label: '1.0: script to reword a required field',
            lang: 'js',
            code: `const field = document.querySelector('slab-text-field');

const check = () => {
  field.setCustomValidity('');

  if (field.validity.valueMissing) {
    field.setCustomValidity(
      'Give the job a name so the crew can find it.',
    );
  }
};

check();
field.addEventListener('input', check);`,
          },
          after: {
            label: '1.1: markup',
            lang: 'html',
            code: `<slab-text-field label="Job name" required>
  <span slot="validity-message">
    Give the job a name so the crew can find it.
  </span>
</slab-text-field>`,
          },
          examples: [
            {
              title: 'Your own words',
              text: "The snippet above, live. Tab into the field and away again, and your message shows in place of the browser's.",
              example: `<slab-styled-text-field label="Job name" required>
  <span slot="validity-message">
    Give the job a name so the crew can find it.
  </span>
</slab-styled-text-field>`,
            },
            {
              title: 'Errors from your server',
              text: "`custom-validity` is `setCustomValidity()` as an attribute, so a page rendered on a server can say what's wrong. It shows at once, with no script. Set it to an empty string to clear it.",
              example: `<slab-styled-text-field
  label="Email"
  type="email"
  value="sam@example.com"
  custom-validity="That email already has an account."
></slab-styled-text-field>`,
            },
            {
              title: 'Every control',
              wide: true,
              text: "Checkbox, Select and the rest of the form controls take the slot too, so a whole form's errors read the same. Tab through both and away.",
              example: `<slab-styled-checkbox
  label="I've read the safety notes"
  required
>
  <span slot="validity-message">
    Read the safety notes before you book.
  </span>
</slab-styled-checkbox>

<slab-styled-select
  label="Crew"
  placeholder="Pick a crew"
  required
>
  <slab-styled-option value="north">North</slab-styled-option>
  <slab-styled-option value="south">South</slab-styled-option>
  <span slot="validity-message">
    Pick a crew for this job.
  </span>
</slab-styled-select>`,
            },
            {
              title: 'A message for each problem',
              text: 'The slot is markup, so it can hold a link or your page\'s own language, and you can change it. Pick the words on "invalid", which fires just before the message shows, and `validity` says what\'s wrong.',
              code: {
                label: 'index.js',
                lang: 'js',
                code: `const field = document.querySelector('slab-text-field');
const message = field.querySelector('[slot="validity-message"]');

field.addEventListener('invalid', () => {
  message.textContent = field.validity.valueMissing
    ? 'Enter an email so we can send the schedule.'
    : "That doesn't look like an email. Check for typos?";
});`,
              },
            },
          ],
          href: 'components/form/#validation',
          more: 'Read the validation guide, in every framework',
        },
      ],
    },
    highlights: [],
  },
  {
    version: '1.0.0',
    dedication: {
      by: 'Tony Ward',
      donation:
        "If you'd like to remember Doug too, please consider a donation to the [Melanoma Research Alliance](https://give.curemelanoma.org/give/296895/#!/donation/checkout), which funds melanoma research.",
      href: 'https://github.com/dmiller9911',
      name: 'Doug Miller',
      text: 'This 1.0 release is dedicated to my childhood friend, Doug Miller. We were friends for 30 years. He got me into web development and open source software. He lost his battle with melanoma last year. Today is his birthday. So I dedicate this to him. Rest in peace, buddy. I love and miss you.',
    },
    summary:
      'A stable API, with typed events for every framework, custom states in the manifest, and validity, read-only fields and opening from code where they were missing.',
    intro:
      "1.0.0 adds no components. It fills the gaps between the ones there are, so each attribute, method and event works the same way wherever it appears, and it settles the API. From here on, nothing's removed without a deprecation first. It's a major release, with a few changes to check before you upgrade.",
    tldr: {
      points: [
        'Every event is typed in React, Vue, Svelte and plain TypeScript, down to its `detail`.',
        'Each custom state is in `custom-elements.json` with a description, so `:state()` selectors are documented beside parts and attributes.',
        '`readonly`, the validity API, `show()` and `hide()`, and a cancelable "beforetoggle" are on every element they make sense for.',
        'Every element with `open` dispatches "toggle" as a `ToggleEvent` and matches `:state(open)`.',
        'Nothing goes away without a deprecation first, and a deprecated API lasts until the next major version.',
      ],
      additions: [
        {
          title: 'Framework types',
          href: 'get-started/#typescript',
          text: "Import `slab-elements/react.js`, `svelte.js` or `vue.js` once, and every tag's properties are checked in your templates.",
        },
        {
          title: 'Typed events',
          href: 'get-started/#typescript',
          text: 'The JSX, Vue and Svelte types include an `on` prop for each event, and `SlabElementEvents` maps each element to its events for `addEventListener`.',
        },
        {
          title: 'Imports on a server',
          href: 'get-started/#frameworks',
          text: 'Importing an element while Next.js, Astro or SvelteKit renders a page on the server no longer throws "window is not defined".',
        },
        {
          title: 'Smaller bundles',
          href: 'get-started/#import',
          text: "Elements no longer bundle Slab's whole `package.json` to read their version, which was about 9 KB before compression.",
        },
        {
          title: 'Custom states',
          href: 'components/',
          text: "Each component's page lists its `:state()`s in a table beside its parts, and so does `custom-elements.json`. Every element with `open` matches `:state(open)`, and every one with `disabled` matches `:state(disabled)`.",
        },
        {
          title: 'Read-only fields',
          href: 'components/combobox/',
          text: "Combobox and Tags Input take `readonly`, as Rating does. The value stays focusable and still submits, but can't be changed.",
        },
        {
          title: 'Validity',
          href: 'components/slider/',
          text: 'Slider, Range Slider, Color Picker and Editable have `setCustomValidity()`, `validationMessage` and a `validity-message` part, like the other fields.',
        },
        {
          title: 'Opening from code',
          href: 'components/tooltip/',
          text: 'Tooltip, Hover Card and Combobox open and close from code without their delays, as Popover and Menu do.',
        },
        {
          title: 'Stopping an open',
          href: 'get-started/',
          text: 'Every element built on a popover dispatches a cancelable "beforetoggle" before it opens or closes, so an open can be stopped.',
        },
        {
          title: 'Toggle events everywhere',
          href: 'components/dialog/',
          text: 'Dialog, Alert Dialog, Drawer and Toast dispatch "toggle" too, so every element with `open` has it.',
        },
        {
          title: 'Closing like a dialog',
          href: 'components/dialog/',
          text: 'Dialog, Drawer, Alert Dialog and Command Palette have `requestClose()`, as a native `<dialog>` does. It dispatches a cancelable "cancel" first.',
        },
        {
          title: 'Native events',
          href: 'components/editable/',
          text: 'Editable dispatches "input" before "change", like every other field, and the 25 form controls that validate list their "invalid" event in the types and the manifest.',
        },
        {
          title: 'Deprecations',
          href: 'get-started/#deprecations',
          text: "After 1.0, an API that's going away gets a `@deprecated` note in the types and the manifest and a badge in these docs, and it sticks around for at least a minor release before the next major removes it.",
        },
        {
          title: 'Agent skill',
          href: 'llms/',
          text: 'The package includes a skill that teaches coding agents to use Slab the native way, with a reference for every component built from the manifest. Add it with `npx skills add ynotdraw/slab-elements --skill slab`.',
        },
        {
          title: 'Upgrade to 1.0',
          href: 'upgrade/',
          text: 'Every change since 0.1 that can break something, in one guide, with what to change for each.',
        },
      ],
      fixes: [],
      checks: [],
      upgradeGuide: true,
    },
    highlights: [],
  },
  {
    version: '0.3.1',
    summary:
      'Eight new components, from Table to Date Range Picker, submenus in Menu, and Listboxes of thousands of Options.',
    intro:
      "0.3.1 brings eight new components, submenus for Menu, and a `virtual` attribute for Listbox and Combobox that keeps a list of thousands of Options quick. It's a patch release with nothing to restyle, so updating is safe.",
    tldr: {
      points: [
        'Eight new components, each headless, with its keyboard, ARIA and form support done.',
        'Table, Grid List and Sortable List for data, and Date Picker and Date Range Picker for days.',
        'Menus open submenus, from the keyboard, a click or the pointer resting on a Menu Item.',
        'Listbox and Combobox take `virtual`, and are much faster with long lists either way.',
        'Nothing to restyle: every change adds to what you have.',
      ],
      additions: [
        {
          title: 'Submenus',
          href: 'components/menu/',
          text: 'A `slab-menu` inside another, with a `slab-menu-item` as its anchor, opens beside that Menu Item. Right, Enter or a pause under the pointer opens it, and Left or Escape closes it.',
        },
        {
          title: 'Virtual lists',
          href: 'components/listbox/',
          text: '`virtual` on Listbox and Combobox lays out only the Options near view, while the keys, typeahead, filtering and selection still reach every one.',
        },
        {
          title: 'Showcase',
          href: 'showcase/',
          text: 'Four pages built from Slab and themed four ways, to see the components together in something like an app.',
        },
      ],
      fixesTitle: 'Fixes',
      fixesLede: "A line each, and the components it's in.",
      fixes: [
        {
          title: 'Screenreaders',
          fixes: [
            {
              text: "The anchor's `aria-details` points at the card, and a `label` makes the card a named group.",
              components: ['hover-card'],
            },
          ],
        },
        {
          title: 'Speed',
          fixes: [
            {
              text: 'A thousand Options appear at once rather than in seconds, since an Option that connects or changes no longer makes work for every other.',
              components: ['listbox', 'combobox'],
            },
          ],
        },
      ],
      checks: [],
    },
    highlights: [
      {
        component: 'table',
        wide: true,
        title: 'Table',
        text: 'Rows and cells that components can render into, laid out like a native `<table>`. A `sortable` Column Header sorts its column and says how.',
      },
      {
        component: 'alert-dialog',
        title: 'Alert Dialog',
        text: "A modal Dialog that asks before something can't be undone. Focus starts on Cancel, and a click outside doesn't close it.",
      },
      {
        component: 'toggle-button',
        title: 'Toggle Button',
        text: "A native button with `aria-pressed`, for one setting that's on or off, such as Bold or Mute.",
      },
      {
        component: 'grid-list',
        wide: true,
        title: 'Grid List',
        text: 'Rows that hold their own buttons, links and checkboxes. Up and Down move between rows, Left and Right into them, and rows can be selected.',
      },
      {
        component: 'date-picker',
        title: 'Date Picker',
        text: 'A Date Field with a button that opens a Calendar in a popover, the same in every browser and yours to style.',
      },
      {
        component: 'search-field',
        title: 'Search Field',
        text: 'A search input with a button that clears it, and Escape that does the same in every browser.',
      },
      {
        component: 'date-range-picker',
        wide: true,
        title: 'Date Range Picker',
        text: 'A Date Range Field with one range Calendar in a popover, so the start and the end are picked together.',
      },
      {
        component: 'sortable-list',
        wide: true,
        title: 'Sortable List',
        text: "A list put in order by dragging each item's handle or with the keyboard, while a screenreader hears where the item is.",
      },
    ],
  },
  {
    version: '0.3.0',
    summary:
      'Values screenreaders read the way you mean them, headings in Disclosure, dialogs in Popover, and the rest of the accessibility audit.',
    intro:
      "0.3.0 finishes the accessibility audit 0.2.0 began. Sliders, meters and ratings can say what their numbers mean, Disclosure and Popover take the roles they're used for, and Calendar, File Drop and Command Palette say what just happened. It's a minor release because Splitter's separator moved its focus, so check how you style it.",
    tldr: {
      points: [
        'Slider, Range Slider, Meter, Progress and Rating take `formatValue`, so a screenreader reads "$40" or "3 of 5 GB" rather than a bare number.',
        "Disclosure's label can be a heading, and a Popover with a `label` is a dialog.",
        'Calendar ranges, File Drop and Command Palette tell screenreaders what just happened.',
        "Splitter's separator is a native range input inside, so phone screenreaders move it with a swipe.",
        "Splitter's focus ring moves to a `focus-visible` part.",
      ],
      additions: [
        {
          title: 'Values that read right',
          href: 'components/slider/',
          text: '`formatValue`, a function of the value whose result screenreaders read, such as "$40" or "3 stars", in Slider, Range Slider, Meter, Progress and Rating.',
        },
        {
          title: 'Disclosure headings',
          href: 'components/disclosure/',
          text: "`heading-level` puts Disclosure's label in a heading of that level, as the APG's accordion does, so it's in a screenreader's list of headings.",
        },
        {
          title: 'Popover dialogs',
          href: 'components/popover/',
          text: 'With `label`, a Popover is a non-modal dialog named by it, for one that holds a form or controls rather than a few words.',
        },
      ],
      fixesTitle: 'Fixes',
      fixesLede:
        "The last of the accessibility audit, and two parts back in the manifest. A line each, and the components it's in.",
      fixes: [
        {
          title: 'Screenreaders',
          fixes: [
            {
              text: "A range's first day, and then the whole range, are announced as they're picked.",
              components: ['calendar'],
            },
            {
              text: 'A drop says how many files were added, and how many were left out.',
              components: ['file-drop'],
            },
            {
              text: 'How many results are left is announced once typing pauses, as in Combobox.',
              components: ['command-palette'],
            },
          ],
        },
        {
          title: 'Touch and target size',
          fixes: [
            {
              text: 'The separator is a native range input, so phone screenreaders move it with a swipe.',
              components: ['splitter'],
            },
            {
              text: "The styled box is 24 pixels square, WCAG 2.5.8's smallest target.",
              components: ['checkbox'],
            },
          ],
        },
        {
          title: 'Editors and docs',
          fixes: [
            {
              text: "The thumbs' parts are listed in the elements manifest again.",
              components: ['range-slider', 'color-picker'],
            },
          ],
        },
      ],
      checks: [
        {
          title: "Splitter's focus ring",
          text: "The separator holds a hidden range input that takes focus, so it isn't `[role=separator]` and doesn't match `:focus-visible`. Style its ring through the `focus-visible` part.",
          before:
            'slab-splitter::part(separator):focus-visible {\n  outline: 3px solid;\n}',
          after:
            'slab-splitter::part(separator focus-visible) {\n  outline: 3px solid;\n}',
        },
      ],
    },
    highlights: [],
  },
  {
    version: '0.2.0',
    summary:
      'Ten new components, from Command Palette to Feed, translations, and an accessibility pass over the rest.',
    intro:
      "0.2.0 brings ten new components, `registerStrings()` to translate what the elements say, and the fixes from an accessibility audit of every component. It's a minor release because Range Slider's and Color Picker's thumbs moved their focus, so check how you style it.",
    tldr: {
      points: [
        'Ten new components, each headless, with its keyboard, ARIA and form support done.',
        'Checkbox and radio Menu Items, and Option Groups for Listbox, Select and Combobox.',
        "`registerStrings()` translates the words Slab's elements say on their own.",
        'Screenreaders now hear the labels, hints, errors and results they used to miss.',
        "Range Slider's and Color Picker's focus rings move to a `focus-visible` part.",
      ],
      additions: [
        {
          title: 'Checkbox and radio Menu Items',
          href: 'components/menu/',
          text: 'Menu Item takes `type="checkbox"` or `type="radio"`, and the new Menu Group names a set of radios in a Menu or Context Menu.',
        },
        {
          title: 'Option Group',
          href: 'components/listbox/',
          text: "Options under a heading in Listbox, Select and Combobox. The arrow keys and typeahead go across groups, and Combobox hides one that's filtered empty.",
        },
        {
          title: 'Translations',
          href: 'get-started/#words',
          text: '`registerStrings()`, from `slab-elements/strings.js`, words what the elements say, such as "Dismiss" or "Next slide", for the nearest `lang`.',
        },
      ],
      fixes: [
        {
          title: 'Screenreaders',
          fixes: [
            {
              text: "`aria-*` on a component's host reaches the element a screenreader reads.",
              components: [
                'checkbox',
                'color-picker',
                'combobox',
                'date-field',
                'disclosure',
                'file-drop',
                'number',
                'pin-input',
                'range-slider',
                'slider',
                'switch',
                'text-field',
                'textarea',
                'time-field',
              ],
            },
            {
              text: "The browser's own message, in its language, when a built-in constraint fails.",
              components: [
                'text-field',
                'textarea',
                'number',
                'date-field',
                'time-field',
                'file-drop',
                'checkbox',
                'checkbox-group',
                'radio-group',
                'listbox',
                'select',
                'combobox',
                'rating',
                'pin-input',
              ],
            },
            {
              text: "Field's description and error describe its control, and mark it invalid.",
              components: ['field'],
            },
            {
              text: "Groups and Switch say when they're invalid.",
              components: ['checkbox-group', 'radio-group', 'switch'],
            },
            {
              text: 'Combobox announces how many results are left, and which tag was removed.',
              components: ['combobox'],
            },
          ],
        },
        {
          title: 'Keyboard',
          fixes: [
            {
              text: 'Left and Right follow the reading direction, right to left too.',
              components: [
                'tabs',
                'toolbar',
                'toggle-group',
                'radio-group',
                'menubar',
                'tree',
                'calendar',
                'color-picker',
                'combobox',
              ],
            },
            {
              text: "Enter is left to an input method while it's composing.",
              components: ['text-field', 'number', 'pin-input', 'combobox'],
            },
            {
              text: "A click on the label focuses the control, as a native select's does.",
              components: ['select', 'listbox'],
            },
            {
              text: 'Toasts with an action stay open, and F6 moves focus to them.',
              components: ['toast'],
            },
          ],
        },
        {
          title: 'Motion, color and touch',
          fixes: [
            {
              text: 'Autoplay stops under reduced motion, and for good once focus moves in.',
              components: ['carousel'],
            },
            {
              text: 'The colors to pick from stay in forced colors.',
              components: ['color-picker'],
            },
            {
              text: 'Thumbs are native range inputs, so phone screenreaders adjust them with a swipe.',
              components: ['range-slider', 'color-picker'],
            },
          ],
        },
      ],
      checks: [
        {
          title: "Range Slider's focus ring",
          text: "Each thumb holds a hidden range input that takes focus, so the thumb itself isn't `[role=slider]` and doesn't match `:focus-visible`. Style its ring through the `focus-visible` part.",
          before:
            'slab-range-slider::part(start):focus-visible {\n  outline: 3px solid;\n}',
          after:
            'slab-range-slider::part(start focus-visible) {\n  outline: 3px solid;\n}',
        },
        {
          title: "Color Picker's focus ring",
          text: 'The same for the area, hue and alpha thumbs. The area has a second hidden input, for brightness, out of the tab order.',
          before:
            'slab-color-picker::part(hue-thumb):focus-visible {\n  outline: 3px solid;\n}',
          after:
            'slab-color-picker::part(hue-thumb focus-visible) {\n  outline: 3px solid;\n}',
        },
      ],
    },
    highlights: [
      {
        component: 'command-palette',
        title: 'Command Palette',
        text: 'A Dialog with a search box and a list of commands. Typing filters them, and Enter runs the best match.',
      },
      {
        component: 'hover-card',
        title: 'Hover Card',
        text: 'A preview of where a link goes, on hover and keyboard focus, with room for links of its own.',
      },
      {
        component: 'navigation-menu',
        wide: true,
        title: 'Navigation Menu',
        text: "A site's navigation as the APG's disclosure navigation, with buttons that show lists of links.",
      },
      {
        component: 'tags-input',
        title: 'Tags Input',
        text: "A text input that turns what's typed or pasted into tags, each submitted as its own value.",
      },
      {
        component: 'editable',
        title: 'Editable',
        text: 'Text edited in place, with a button that becomes an input. Enter commits and Escape discards.',
      },
      {
        component: 'date-range-field',
        wide: true,
        title: 'Date Range Field',
        text: 'Two native date inputs, each bounded by the other, that submit a start and an end.',
      },
      {
        component: 'copy-button',
        title: 'Copy Button',
        text: "Copies `value`, or another element's text with `from`, and says so to screenreaders.",
      },
      {
        component: 'password-field',
        title: 'Password Field',
        text: 'A password input with a toggle button that shows and hides what was typed.',
      },
      {
        component: 'steps',
        wide: true,
        title: 'Steps',
        text: 'Where the user is in a checkout or a wizard, with Steps they can go back to when `navigable`.',
      },
      {
        component: 'feed',
        wide: true,
        title: 'Feed',
        text: 'Articles that load as the user scrolls, with Page Down and Page Up between them.',
      },
    ],
  },
  {
    version: '0.1.3',
    summary:
      'Nine new components, from Menubar to Color Picker, and ranges of days in Calendar.',
    intro:
      "0.1.3 is Slab's biggest release since the first. It fills in most of what was left of the APG's patterns, with nine new components and a `range` attribute for Calendar. Each is headless, as always. Slab handles the keyboard, focus, ARIA and forms, and how it looks is up to you. Every example below is live, and styled the way this site styles them.",
    highlights: [
      {
        component: 'menubar',
        title: 'Menubar',
        text: 'A row of Menus, such as File, Edit and View, as in a desktop app. Tab reaches it once, and Left and Right move between the Menus, open or not. Each Menu is a plain `slab-menu`, unchanged.',
      },
      {
        component: 'context-menu',
        title: 'Context Menu',
        text: "Menu Items in place of the browser's own menu, opened at the pointer on a right-click, where it was pressed on a long-press, and from the keyboard with Shift+F10 or the Menu key.",
      },
      {
        component: 'carousel',
        title: 'Carousel',
        text: "Slides in a CSS scroll snap container, so swiping and scrolling are the browser's own. Previous, Next and the markers are real buttons, so they work and look the same in every browser, and slides out of view are `inert`.",
      },
      {
        component: 'color-picker',
        title: 'Color Picker',
        text: 'A saturation and brightness area, hue and alpha sliders, a hex field and swatches, all from the keyboard as well as the pointer. The form gets a "#rrggbb", or "#rrggbbaa" with `alpha`.',
      },
      {
        component: 'rating',
        title: 'Rating',
        text: 'Native radios, one per star, that preview the value under the pointer. With `step="0.5"`, each star is two radios, so the value can be a half.',
      },
      {
        component: 'pin-input',
        title: 'Pin Input',
        text: 'A PIN or one-time code as a row of inputs that submits as one value. A pasted or autofilled code is spread across them, with separators like "-" left out.',
      },
      {
        component: 'splitter',
        title: 'Splitter',
        text: 'Two panes and a separator between them that resizes them. Drag it, move it with the arrow keys, or press Enter to collapse the first pane and restore it.',
      },
      {
        component: 'range-slider',
        title: 'Range Slider',
        text: 'Two thumbs on one track for a range, such as a price from and to. They can meet but not pass, and the form gets both values.',
      },
      {
        component: 'time-field',
        title: 'Time Field',
        text: 'A native time input with the same API as Date Field. Its value is a 24-hour "hh:mm" whatever clock the browser shows, and a `max` earlier than `min` is a range across midnight.',
      },
      {
        component: 'calendar',
        title: 'Calendar ranges',
        text: 'Calendar takes `range`, to pick a range of days rather than one. The first day picked starts it and the second ends it, and `value` is an ISO 8601 interval, "yyyy-mm-dd/yyyy-mm-dd".',
        example:
          '<slab-styled-calendar range value="2026-10-19/2026-10-23"></slab-styled-calendar>',
        usage:
          '<slab-calendar range value="2026-03-09/2026-03-13"></slab-calendar>',
      },
    ],
    notes: [
      {
        id: 'frameworks',
        title: 'Docs in your framework',
        component: 'range-slider',
        text: "Every component's page now shows its usage in React, Lit, Vue and Svelte, as well as plain HTML. And its styled example, under \"Copy and own it\", comes in each too, as the Lit subclass, or the same styles as plain CSS with a small component around the element for React and Vue. Here's [Range Slider](components/range-slider/)'s usage.",
      },
    ],
  },
];

// "0.1.10" is after "0.1.9", so they're compared a number at a time.
const compare = (a: string, b: string) => {
  const [x, y] = [a, b].map((version) => version.split('.').map(Number));

  for (let index = 0; index < 3; index++) {
    const difference = (x![index] ?? 0) - (y![index] ?? 0);

    if (difference !== 0) {
      return difference;
    }
  }

  return 0;
};

/** Whether a version is out, by the package's own version. */
export const isPublished = (version: string) => compare(version, current) <= 0;

export interface Release {
  announcement?: Announcement;

  // Each change, as HTML: one line of text, with `code` spans and links.
  changes: string[];

  // The same changes as Markdown, for the page's twin.
  markdown: string[];

  published: boolean;
  version: string;
}

// Changesets writes each change as "[#11](…) [`e5b3ee2`](…) Thanks
// [@ynotdraw](…)! - Combobox takes…". The pull request is kept, and the
// commit and the thanks are left out.
const parse = (text: string) => ({
  body: text.replace(/^.*?Thanks \[@[^\]]+\]\([^)]+\)! - /, ''),
  pr: /^\[#(\d+)\]\(([^)]+)\)/.exec(text),
});

// A paragraph of a change, or a list when each of its lines is an item.
const block = (text: string) =>
  /^\s*- /.test(text)
    ? `<ul>${text
        .split(/^\s*- /m)
        .slice(1)
        .map((item) => `<li>${linked(item)}</li>`)
        .join('')}</ul>`
    : `<p>${linked(text)}</p>`;

const change = (text: string) => {
  const { body, pr } = parse(text);
  const link = pr ? ` <a class="pr" href="${pr[2]}">#${pr[1]}</a>` : '';

  const blocks = body.split(/\n\s*\n/);

  if (blocks.length === 1) {
    return `${linked(body)}${link}`;
  }

  // A change of more than one paragraph, such as 1.0's dedication, keeps
  // them, with the pull request at the end of the first.
  const [first = '', ...rest] = blocks;

  return [`<p>${linked(first)}${link}</p>`, ...rest.map(block)].join('');
};

const changeMarkdown = (text: string) => {
  const { body, pr } = parse(text);

  return pr ? `${body} ([#${pr[1]}](${pr[2]}))` : body;
};

/** Every release, newest first, with any announced but not out yet first. */
export function releases(): Release[] {
  const logged = changelog
    .split(/^## /m)
    .slice(1)
    .map((section) => {
      const [version = '', ...lines] = section.split('\n');

      const items = lines
        .join('\n')
        .split(/^- /m)
        .slice(1)
        .map((item) => item.replace(/\n#{3}[^\n]*/g, '').trim());

      return {
        changes: items.map(change),
        markdown: items.map(changeMarkdown),
        version: version.trim(),
      };
    });

  const upcoming = announcements
    .filter(
      ({ version }) => !logged.some((release) => release.version === version),
    )
    .map(({ version }) => ({ changes: [], markdown: [], version }));

  return [...upcoming, ...logged]
    .sort((a, b) => compare(b.version, a.version))
    .map((release) => ({
      ...release,
      announcement: announcements.find(
        ({ version }) => version === release.version,
      ),
      published: isPublished(release.version),
    }));
}
