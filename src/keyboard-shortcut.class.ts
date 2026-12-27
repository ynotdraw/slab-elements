import { html, isServer, nothing } from 'lit';
import { property } from 'lit/decorators.js';
import LitElement from './library/lit-element.js';
import isComposing from './library/is-composing.js';
import StringsController, {
  keyboardShortcutStrings,
} from './library/strings.js';
import slab from './library/version.js';

type Platform = 'apple' | 'other' | 'windows';

// In the order Apple's menus show them, which Windows and Linux follow too.
const modifiers = ['Control', 'Alt', 'Shift', 'Meta'] as const;

type Modifier = (typeof modifiers)[number];

const modifierKeys = {
  Alt: 'altKey',
  Control: 'ctrlKey',
  Meta: 'metaKey',
  Shift: 'shiftKey',
} as const;

interface Shortcut {
  key: string;
  modifiers: Set<Modifier>;
}

// What it presses when it's inside one of these, as a `<label>` labels the
// control it's wrapped around. Any custom element counts, so it presses an
// Option, a Menu Item or a button of your own.
const controls =
  'a[href], area[href], button, input, select, summary, textarea, [contenteditable]';

// Inputs that take typing, which a shortcut focuses rather than clicks, and
// where a key without Control, Alt or Meta is typed rather than run.
const textInputTypes = new Set([
  'date',
  'datetime-local',
  'email',
  'month',
  'number',
  'password',
  'search',
  'tel',
  'text',
  'time',
  'url',
  'week',
]);

// A printable character on a US keyboard. Alt on a Mac types something else,
// such as "ç" for Alt+C, and so does a layout for another script.
const printableAscii = /^[!-~]$/;

function currentPlatform(): Platform {
  const { userAgentData } = navigator as Navigator & {
    userAgentData?: { platform: string };
  };

  // `platform` is deprecated, but it's the only one Firefox and Safari have.
  const name = userAgentData?.platform ?? navigator.platform;

  if (/mac|iphone|ipad|ipod/i.test(name)) {
    return 'apple';
  }

  return /win/i.test(name) ? 'windows' : 'other';
}

function isTextEntry(element: unknown): boolean {
  if (element instanceof HTMLInputElement) {
    return textInputTypes.has(element.type);
  }

  // `setRangeText()` is what Slab's text fields have in common with a native
  // one.
  return (
    element instanceof HTMLElement &&
    (element instanceof HTMLSelectElement ||
      element.isContentEditable ||
      'setRangeText' in element)
  );
}

// Whether `node` is inside `ancestor` the way it's shown: through the slot
// it's assigned to and out of each shadow root to its host.
function isShownInside(ancestor: Node, node: Node) {
  let current: Node | null = node;

  while (current) {
    if (current === ancestor) {
      return true;
    }

    current =
      (current instanceof Element ? current.assignedSlot : null) ??
      (current instanceof ShadowRoot ? current.host : current.parentNode);
  }

  return false;
}

/**
 * A keyboard shortcut, shown as the keys to press, that presses a button,
 * follows a link, chooses an Option or focuses a field when they're pressed,
 * anywhere on the page.
 *
 * Put it inside what it presses, or point at it with `for`, the way a
 * `<label>` names its control. Inside a button, link, `<summary>`, form
 * control or any custom element, such as an Option or a Menu Item, that's what
 * it presses. `control` is that element, as a `<label>`'s is.
 *
 * Its control gets the keys as `aria-keyshortcuts`, so a screenreader says
 * them when it reads the control. The keys it shows are hidden from
 * screenreaders when it's inside its control, so they aren't read twice.
 *
 * `keys` is written the way `aria-keyshortcuts` is: modifiers and a key
 * joined by "+", such as "Control+Shift+P", and more than one shortcut
 * separated by spaces. The key is a `KeyboardEvent.key`, such as "k", "/",
 * "Enter" or "ArrowUp", and "Space" is the space bar. "Mod" is Command on
 * Apple devices and Control everywhere else, so "Mod+K" is ⌘K on a Mac and
 * Ctrl+K on Windows. It shows the first shortcut in the platform's own way,
 * ⌘K on a Mac and Ctrl+K elsewhere.
 *
 * Pressing the keys sends "shortcut" from it. Unless that's canceled, a text
 * field it's for is focused and anything else is clicked, as `accesskey`
 * does. Cancel it to do something else, or listen for it without a control.
 *
 * Shortcuts stay out of the way:
 *
 * - A key without Control, Alt or Meta, such as "/" or "?", doesn't run while
 *   the user is typing in a field.
 * - Nothing runs while its control is disabled, or it is, or for a key that's
 *   held down and repeating.
 * - While a modal is open, only shortcuts inside it run.
 * - A key that something else on the page has already handled, by canceling
 *   its "keydown", doesn't run.
 * - When two shortcuts share keys, only one runs: the first one connected
 *   whose control, or itself without one, is shown, or the first one
 *   connected when none is. So a copy in a hidden tab doesn't take a shown
 *   one's keys, and an Option in a closed Command Palette still runs.
 *
 * Shift is left alone for a symbol such as "?" or "/", since which of them
 * need Shift depends on the keyboard. A letter or a digit is also matched by
 * where its key is, so a shortcut with Alt works on a Mac and one with a
 * letter works on a keyboard for another script.
 *
 * In a Command Palette, put it in an Option to show the Option's shortcut,
 * and the shortcut chooses that Option whether the palette is open or not.
 *
 * Put anything in it to show that rather than the keys, which are otherwise
 * shown in English unless strings are registered for the page's language.
 * Style them through their parts.
 *
 * @attr {boolean} [disabled=false] - Turns it off. It's still shown, but its keys do nothing and its control doesn't get them as `aria-keyshortcuts`.
 * @attr {string} [for] - The ID of the element it presses, in the same root. Without it, it presses the button, link, form control or custom element it's in.
 * @attr {string} [keys=''] - The keys, the way `aria-keyshortcuts` writes them, such as "Control+Shift+P", with more than one separated by spaces. "Mod" is Meta on Apple devices and Control elsewhere.
 *
 * @slot {Element | string} - What it shows in place of the keys
 *
 * @csspart key - Each key
 * @csspart keys - The keys
 * @csspart separator - The "+" between keys, on platforms other than Apple's
 *
 * @fires {Event} shortcut - When its keys are pressed, before its control is clicked or focused. Cancel it to do something else.
 *
 * @readonly
 * @prop {HTMLElement | null} control - What it presses: the element `for` names, or the button, link, form control or custom element it's in.
 */
export default class KeyboardShortcut extends LitElement {
  // Every one on the page, in the order they were connected. One listener
  // for all of them, so that when several share keys, one that's shown can
  // win over one that isn't, such as an Option in a closed Command Palette or
  // a copy in a hidden tab.
  private static connected = new Set<KeyboardShortcut>();

  /**
   * Turns it off. It's still shown, but its keys do nothing and its control
   * doesn't get them as `aria-keyshortcuts`.
   */
  @property({ reflect: true, type: Boolean })
  disabled = false;

  /**
   * The ID of the element it presses, in the same root. Without it, it
   * presses the button, link, form control or custom element it's in.
   */
  @property({ attribute: 'for', reflect: true })
  htmlFor?: string;

  /**
   * The keys, the way `aria-keyshortcuts` writes them, such as
   * "Control+Shift+P", with more than one separated by spaces. "Mod" is Meta
   * on Apple devices and Control elsewhere.
   */
  @property({ reflect: true, useDefault: true })
  keys = '';

  /** @internal Which version of Slab this is, for debugging. Not public API. */
  @property({ reflect: true })
  readonly version: string = slab.version;

  /**
   * What it presses: the element `for` names, or the button, link, form
   * control or custom element it's in.
   */
  get control(): HTMLElement | null {
    // A server knows nothing about what it's in.
    /* v8 ignore next 3 */
    if (isServer) {
      return null;
    }

    if (this.htmlFor) {
      const root = this.getRootNode();

      const control =
        root instanceof Document || root instanceof ShadowRoot
          ? // `getElementById()` rather than `querySelector()`, which would
            // need the ID escaped.
            // eslint-disable-next-line unicorn/prefer-query-selector
            root.getElementById(this.htmlFor)
          : null;

      return control instanceof HTMLElement ? control : null;
    }

    const parent = this.parentElement;

    return parent &&
      (parent.localName.includes('-') || parent.matches(controls))
      ? parent
      : null;
  }

  private static onKeydown = (event: KeyboardEvent) => {
    if (event.defaultPrevented || isComposing(event)) {
      return;
    }

    const runnable = [...KeyboardShortcut.connected].filter((shortcut) =>
      shortcut.#isRunnable(event),
    );

    const shortcut =
      runnable.find((shortcut) =>
        (shortcut.control ?? shortcut).checkVisibility(),
      ) ?? runnable.at(0);

    if (shortcut) {
      shortcut.#run(event);
    }
  };

  override connectedCallback() {
    super.connectedCallback();

    if (KeyboardShortcut.connected.size === 0) {
      globalThis.addEventListener('keydown', KeyboardShortcut.onKeydown);
    }

    KeyboardShortcut.connected.add(this);
    this.#syncAriaKeyShortcuts();
  }

  override disconnectedCallback() {
    super.disconnectedCallback();
    KeyboardShortcut.connected.delete(this);

    if (KeyboardShortcut.connected.size === 0) {
      globalThis.removeEventListener('keydown', KeyboardShortcut.onKeydown);
    }

    this.#syncAriaKeyShortcuts();
  }

  override render() {
    const platform = currentPlatform();
    const [shortcut] = this.#shortcuts(platform);
    const { control } = this;
    const isInsideControl = control !== null && isShownInside(control, this);

    const keys = shortcut
      ? [
          ...modifiers.filter((key) => shortcut.modifiers.has(key)),
          shortcut.key,
        ]
      : [];

    return html`<kbd
      aria-hidden=${isInsideControl ? 'true' : 'false'}
      part="keys"
      ><!-- The keys --><slot
        ><!--
          What it shows in place of the keys
          @type {Element | string}
        -->${keys.map(
          (key, index) =>
            html`${
                index > 0 && platform !== 'apple'
                  ? html`<span part="separator"
                      ><!-- The "+" between keys, on platforms other than Apple's -->+</span
                    >`
                  : nothing
              }<kbd part="key"
                ><!-- Each key -->${this.#strings.value.keyboardShortcutKey(
                  key,
                  platform,
                )}</kbd
              >`,
        )}</slot
      ></kbd
    >`;
  }

  override updated() {
    this.#syncAriaKeyShortcuts();
  }

  // The control and the value it was given, so they can be taken back off
  // when either changes.
  #applied?: { added: string[]; control: HTMLElement; value: string };

  #strings = new StringsController(this, keyboardShortcutStrings);

  // Whether a modal is open around where the key was pressed, and this isn't
  // in it. Everything outside a modal is inert, so a shortcut there would
  // reach past it.
  #isOutsideModal(event: KeyboardEvent) {
    const modal = event
      .composedPath()
      .find(
        (target) =>
          target instanceof HTMLDialogElement && target.matches(':modal'),
      );

    return modal !== undefined && !isShownInside(modal as Node, this);
  }

  // Whether its keys were pressed and nothing stops them running.
  #isRunnable(event: KeyboardEvent) {
    if (this.disabled) {
      return false;
    }

    const shortcut = this.#shortcuts(currentPlatform()).find((shortcut) =>
      this.#matches(shortcut, event),
    );

    if (!shortcut) {
      return false;
    }

    const isTyping =
      isTextEntry(event.composedPath()[0]) &&
      !shortcut.modifiers.has('Control') &&
      !shortcut.modifiers.has('Alt') &&
      !shortcut.modifiers.has('Meta');

    return (
      !isTyping &&
      !this.control?.matches(':disabled, :state(disabled)') &&
      !this.#isOutsideModal(event)
    );
  }

  #matches(shortcut: Shortcut, event: KeyboardEvent) {
    // Whether a key has case, as a letter does. One that doesn't, such as "?",
    // takes Shift on some keyboards and not on others.
    const isSymbol =
      shortcut.key.length === 1 &&
      shortcut.key.toLowerCase() === shortcut.key.toUpperCase() &&
      !/\d/.test(shortcut.key);

    for (const modifier of modifiers) {
      const isIgnored =
        modifier === 'Shift' && isSymbol && !shortcut.modifiers.has('Shift');

      if (
        !isIgnored &&
        event[modifierKeys[modifier]] !== shortcut.modifiers.has(modifier)
      ) {
        return false;
      }
    }

    const key = shortcut.key.toLowerCase();

    if (event.key.toLowerCase() === key) {
      return true;
    }

    // By where the key is, for one that typed something other than a letter
    // or digit a US keyboard would.
    if (printableAscii.test(event.key)) {
      return false;
    }

    return (
      (/^[a-z]$/.test(key) && event.code === `Key${key.toUpperCase()}`) ||
      (/^\d$/.test(key) && event.code === `Digit${key}`)
    );
  }

  #run(event: KeyboardEvent) {
    // So the browser's own shortcut, such as Control+S saving the page,
    // doesn't run too, even while the key repeats.
    event.preventDefault();

    if (event.repeat) {
      return;
    }

    const isAllowed = this.dispatchEvent(
      new Event('shortcut', {
        bubbles: true,
        cancelable: true,
        composed: true,
      }),
    );

    const { control } = this;

    if (!isAllowed || !control) {
      return;
    }

    if (isTextEntry(control)) {
      control.focus();
    } else {
      control.click();
    }
  }

  // Each shortcut in `keys`. One with a modifier it doesn't know is left out.
  #shortcuts(platform: Platform): Shortcut[] {
    const shortcuts: Shortcut[] = [];

    // Nothing is no keys, as when a framework sets `undefined` or the
    // attribute's removed.
    const keys = (this.keys as string | null | undefined) ?? '';

    for (const text of keys.split(/\s+/)) {
      if (!text) {
        continue;
      }

      // Split on each "+" but a last one, which is the "+" key.
      const parts = text.split(/\+(?!$)/);
      const key = parts.slice(-1).join('');
      const names = new Set<Modifier>();

      for (const part of parts.slice(0, -1)) {
        const name =
          part.toLowerCase() === 'mod'
            ? platform === 'apple'
              ? 'Meta'
              : 'Control'
            : modifiers.find(
                (modifier) => modifier.toLowerCase() === part.toLowerCase(),
              );

        if (name) {
          names.add(name);
        } else {
          names.clear();
          break;
        }
      }

      if (names.size === parts.length - 1) {
        shortcuts.push({
          key: key.toLowerCase() === 'space' ? ' ' : key,
          modifiers: names,
        });
      }
    }

    return shortcuts;
  }

  // Puts its shortcuts on its control as `aria-keyshortcuts`, alongside any
  // the control already has, and takes them off the control it had before.
  #syncAriaKeyShortcuts() {
    const control = this.isConnected && !this.disabled ? this.control : null;

    const value = this.#shortcuts(currentPlatform())
      .map(({ key, modifiers: names }) =>
        [
          ...modifiers.filter((modifier) => names.has(modifier)),
          key === ' ' ? 'Space' : key,
        ].join('+'),
      )
      .join(' ');

    if (this.#applied?.control === control && this.#applied.value === value) {
      return;
    }

    if (this.#applied) {
      const { added } = this.#applied;

      const rest = (
        this.#applied.control.getAttribute('aria-keyshortcuts') ?? ''
      )
        .split(/\s+/)
        .filter((token) => token && !added.includes(token));

      if (rest.length > 0) {
        this.#applied.control.setAttribute('aria-keyshortcuts', rest.join(' '));
      } else {
        this.#applied.control.removeAttribute('aria-keyshortcuts');
      }
    }

    this.#applied = undefined;

    if (control && value) {
      const tokens = (control.getAttribute('aria-keyshortcuts') ?? '')
        .split(/\s+/)
        .filter(Boolean);

      // Only the ones it adds are its to take off again, so one the control
      // already had stays.
      const added = value.split(' ').filter((token) => !tokens.includes(token));

      control.setAttribute(
        'aria-keyshortcuts',
        [...tokens, ...added].join(' '),
      );

      this.#applied = { added, control, value };
    }
  }
}
