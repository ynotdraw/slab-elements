import {
  html,
  isServer,
  type CSSResultGroup,
  type CSSResultOrNative,
  type PropertyValues,
  type TemplateResult,
} from 'lit';
import { property } from 'lit/decorators.js';
import { ifDefined } from 'lit/directives/if-defined.js';
import { createRef, ref } from 'lit/directives/ref.js';
import { when } from 'lit/directives/when.js';
import Dialog from './dialog.class.js';
import assertSlot from './library/assert-slot.js';
import OptionsController from './library/options-controller.js';
import Option from './option.class.js';
import styles from './command-palette.styles.js';

// How long typing has to pause before the number of results is announced.
const announceDelay = 500;
import isComposing from './library/is-composing.js';
import announce from './library/announce.js';
import StringsController, { commandPaletteStrings } from './library/strings.js';

/**
 * A command palette with no visual styles: a Combobox's input and listbox in a
 * Dialog, to find a command by typing its name and run it.
 *
 * It's Dialog, so everything a Dialog does it does too: `showModal()` opening
 * it as a modal, `open` and `show()` opening it non-modally,
 * `close(returnValue)`, `closedby`, the label, a modal's focus trap, Escape
 * closing it,
 * and "cancel" and "close" from the host. Focus goes back to where it was when
 * it closes, which the `<dialog>` does itself. Opening it from a shortcut such
 * as Ctrl+K is left to you, since which keys are free is the page's to know: a
 * Keyboard Shortcut in the button that opens it does it.
 *
 * Inside is the APG's editable combobox with list autocomplete, the way
 * Combobox has it, except that the listbox is always shown rather than in a
 * popover. The input is a `<input role="combobox">`, and the slotted Options
 * are in a `<div role="listbox">` below it. Both are named by the label. Focus
 * stays in the input, which points at the active Option with
 * `aria-activedescendant`. Read or set it with `activeOption`.
 *
 * Opening it empties the input, and the first Option is the active one.
 * Typing filters the Options by `filter`, a case-insensitive substring of each
 * Option's text unless it's replaced, and makes the first one left the active
 * one, so Enter runs the best match. An Option that doesn't match is hidden.
 * With none left, the listbox is hidden too, the host matches
 * `:state(empty)`, and whatever is slotted into `empty` is shown. Once typing
 * pauses, screenreaders are told how many Options are left, by
 * `resultsLabel`, or with none left, the text slotted into `empty` when
 * there is some.
 *
 * ArrowDown and ArrowUp move the active Option, stopping at each end and
 * skipping disabled Options. Enter and a click choose the active Option: the
 * palette closes with that Option's `value` as its `returnValue`, so a "close"
 * handler reads `returnValue` to know what to run. Closing any other way
 * leaves `returnValue` empty. Home, End and the other caret keys stay the
 * input's.
 *
 * Choosing an Option sends "run" from it, so a "run" handler reads
 * `event.target.value` to know what to run. A Keyboard Shortcut in an Option
 * shows that command's keys beside it, and pressing them runs the Option
 * whether the palette is open or not. Open, it closes as a click would.
 * Closed, it stays closed and sends only "run", so a "run" handler runs every
 * command, however it's chosen.
 *
 * A Close button follows the input, so it can be closed without a keyboard.
 * A click on the backdrop closes it only with `closedby="any"`, which iOS
 * Safari doesn't support. The button says "Close" unless something is slotted
 * into `close`.
 *
 * The input's "input" leaves the host as it is, and `query` is what's been
 * typed, so results can be fetched as the user types. Set `filter` to one that
 * always returns `true` to show the Options you give it as they are.
 *
 * Style it through its parts and `:state(empty)`, the backdrop through
 * `::part(dialog)::backdrop`, and each Option through `:state(active)` and
 * `:state(disabled)`.
 *
 * @attr {'any'|'closerequest'|'none'} [closedby] - Passed to the `<dialog>`. "any" closes it on a click outside it where the browser supports that. Browsers that don't ignore it.
 * @attr {boolean} [hide-label=false] - Hides the label visually and leaves it as the accessible name, for a design that shows the label some other way.
 * @attr {string} [label] - Names it. It's the accessible name, and the visible label where there is one.
 * @attr {boolean} [modal=false] - Opens it as a modal when `open` is set, as `showModal()` does, for a modal opened declaratively. Not on a native `<dialog>`, where `open` always opens a non-modal one. `show()` and `showModal()` open it as they say whatever it is, and a change while it's open waits for it to open again.
 * @attr {boolean} [open=false] - Whether it's open. Setting it opens it non-modally, as `open` does on a `<dialog>`, unless `modal` is set.
 * @attr {string} [placeholder] - Shown while it's empty, as a native input's `placeholder`. It's a hint, not a label.
 *
 * @slot {Option}
 * @slot {Element | string} [close] - What the close button says. "Close" when nothing is slotted.
 * @slot {Element | string} [empty] - Shown when no Option matches what's been typed, such as "No results"
 * @slot {Element | string} [label] - Its heading, in place of `label`
 *
 * @csspart close - Closes the palette with an empty returnValue
 * @csspart dialog - The native dialog. A modal one's backdrop is its ::backdrop
 * @csspart empty - Shows the "empty" slot when no Option matches
 * @csspart input - The input
 * @csspart label - The label
 * @csspart listbox - The Options, below the input
 *
 * @cssstate empty - While no command matches what the user typed, for a "no results" message of your own.
 * @cssstate open - While it's open.
 *
 * @fires {Event} cancel - When something asks it to close: Escape, a click outside with `closedby="any"`, or `requestClose()`. Cancel it to keep it open, as a native dialog's.
 * @fires {Event} close - When it closes, as a native dialog's does.
 * @fires {Event} run - From an Option when it's chosen: clicked, picked with Enter, or its Keyboard Shortcut pressed, even while the palette is closed. Read the command from `event.target.value`.
 * @fires {ToggleEvent} toggle - When it opens or closes, as a `ToggleEvent` with `oldState` and `newState` that doesn't bubble, as a popover's does.
 *
 * @prop {Option | null} activeOption - The Option the user is on, which Enter chooses. It's pointed at rather than focused, so focus stays in the input.
 * @prop {(option: Option, query: string) => boolean} filter - Whether an Option matches what's been typed. A case-insensitive substring of its text by default.
 *
 * @readonly
 * @prop {Option[]} options - Its Options, in order.
 *
 * @readonly
 * @prop {string} query - What's been typed into the input.
 *
 * @prop {(count: number) => string} resultsLabel - What screenreaders are told once typing pauses, from how many Options are left. "No results", "1 result" and so on in English when unset. With none left, whatever is slotted into `empty` is told instead, if anything is.
 * @prop {string} returnValue - The `<dialog>`'s, so `close(returnValue)` and a `<form method="dialog">` set it the way they do natively.
 *
 * @method close - Closes it, setting `returnValue` to the value given, as a native dialog's `close()` does.
 * @param {string} [returnValue]
 *
 * @method requestClose - Asks it to close, as a native dialog's `requestClose()` does: "cancel" first, then a close that sets `returnValue` to the value given, unless "cancel" is canceled.
 * @param {string} [returnValue]
 *
 * @method show - Opens it non-modally, as a native dialog's `show()` does, whether or not `modal` is set. The rest of the page stays interactive.
 * @method showModal - Opens it as a modal, as a native dialog's `showModal()` does, whether or not `modal` is set.
 */
export default class CommandPalette extends Dialog {
  /**
   * Whether an Option matches what's been typed. A case-insensitive substring
   * of its text by default.
   */
  @property({ attribute: false })
  filter: (option: Option, query: string) => boolean = (option, query) => {
    return option.text.toLowerCase().includes(query.toLowerCase());
  };

  @property({ reflect: true })
  placeholder?: string;

  /**
   * What screenreaders are told once typing pauses, from how many Options are
   * left. "No results", "1 result" and so on in English when unset. With none
   * left, whatever is slotted into `empty` is told instead, if anything is.
   */
  @property({ attribute: false })
  resultsLabel: (count: number) => string = (count) =>
    this.#strings.value.commandPaletteResults(count);

  /**
   * The Option the user is on, which Enter chooses. It's pointed at rather
   * than focused, so focus stays in the input.
   *
   * @default null
   */
  get activeOption(): Option | null {
    return this.#options.activeOption;
  }

  set activeOption(option: Option | null) {
    // One that isn't shown can't be pointed at. See `#options`.
    this.#options.activeOption = option;
  }

  // Those assigned to its default slot, for the same reasons as Listbox's.
  get options(): Option[] {
    return this.#options.options;
  }

  /**
   * What's been typed into the input.
   *
   * @default ''
   */
  get query(): string {
    return this.#query;
  }

  // Its input, which is in the shadow root, where Dialog's search of its
  // slotted content wouldn't find it.
  /** @internal For Slab's own subclasses. Not public API. */
  protected override focusContent(): void {
    this.#inputElementRef.value?.focus();
  }

  /** @internal For Slab's own subclasses. Not public API. */
  protected override renderContent(): TemplateResult {
    // A server doesn't know what's in it, so it's not said to be empty.
    const isEmpty = !isServer && this.#visible.length === 0;

    // ARIA goes on attributes rather than on ElementInternals, as it does on
    // Combobox, so Playwright and Axe can test it.
    //
    // `aria-activedescendant` is the exception. See the `activeOption` setter.
    //
    // The listbox is never focused, so its keyboard is the input's.
    //
    /* eslint-disable lit-a11y/click-events-have-key-events */
    return html`<input
        aria-autocomplete="list"
        aria-controls="listbox"
        aria-expanded=${isEmpty ? 'false' : 'true'}
        aria-labelledby="label"
        autocomplete="off"
        data-test="input"
        part="input"
        placeholder=${ifDefined(this.placeholder)}
        role="combobox"
        spellcheck="false"
        type="text"
        @input=${this.#onInputInput}
        @keydown=${this.#onInputKeydown}
        ${ref(this.#inputElementRef)}
      />

      <!--
        A way out that doesn't need a keyboard. Escape is the only other one,
        and a click on the backdrop only closes it with closedby="any", which
        not every browser supports. iOS Safari doesn't.
      -->
      <button
        data-test="close"
        part="close"
        type="button"
        @click=${this.#onCloseClick}
      >
        <!-- Closes the palette with an empty returnValue -->
        <slot name="close">
          <!--
            What the close button says. "Close" when nothing is slotted.
            @type {Element | string}
          -->
          Close
        </slot>
      </button>

      <!--
        Its "mousedown" is cancelled so a click on an Option doesn't take focus
        from the input.
      -->
      <div
        aria-labelledby="label"
        data-test="listbox"
        id="listbox"
        part="listbox"
        role="listbox"
        ?hidden=${isEmpty}
        @click=${this.#onListboxClick}
        @mousedown=${this.#onListboxMousedown}
      >
        <!-- The Options, below the input -->
        <slot ${assertSlot([Option], true)} ${ref(this.#slotElementRef)}>
          <!-- @type {Option} -->
        </slot>
      </div>

      <div data-test="empty" part="empty">
        <!-- Shows the "empty" slot when no Option matches -->
        ${when(
          isEmpty,
          () =>
            html`<slot name="empty">
              <!--
                Shown when no Option matches what's been typed, such as "No results"
                @type {Element | string}
              -->
            </slot>`,
        )}
      </div>`;
  }

  override updated() {
    const visible = this.#visible;

    for (const option of this.options) {
      option.hidden = !visible.includes(option);
    }

    // Opens the `<dialog>` and focuses the input when `open` is set.
    super.updated();

    // Something to run whenever there's a match: the first, when it opens and
    // each time what's typed changes. Closing leaves nothing to point at.
    if (!this.open) {
      this.#options.activeOption = null;
    } else if (!this.#options.activeOption) {
      this.#options.first();
    }

    this.#setState('empty', visible.length === 0);
  }

  override willUpdate(changes: PropertyValues<this>) {
    // A fresh start each time it opens, rather than the last search, and
    // nothing chosen until something is.
    if (changes.has('open') && this.open) {
      this.#query = '';
      this.returnValue = '';

      if (this.#inputElementRef.value) {
        this.#inputElementRef.value.value = '';
      }
    }
  }

  // Functional styles go in here rather than in `styles`, so a subclass that
  // sets its own `styles` keeps them.
  protected static override finalizeStyles(
    subclassStyles: CSSResultGroup = [],
  ): CSSResultOrNative[] {
    return super.finalizeStyles([styles, subclassStyles]);
  }

  constructor() {
    super();
    this.addEventListener('shortcut', this.#onShortcut);
  }

  #announceTimeout?: ReturnType<typeof setTimeout>;

  #inputElementRef = createRef<HTMLInputElement>();

  // Selection is left off. Choosing an Option closes the palette rather than
  // selecting it. Options that don't match what's been typed aren't shown, so
  // they can't be active and the arrow keys skip them.
  #options = new OptionsController(this, {
    activeDescendantElement: () => this.#inputElementRef.value,
    isDisabled: () => false,
    isSelecting: false,
    isShown: (option) => this.#isVisible(option),
    onChange: () => {
      this.requestUpdate();
    },
    slot: () => this.#slotElementRef.value,
  });

  #query = '';

  #slotElementRef = createRef<HTMLSlotElement>();

  #strings = new StringsController(this, commandPaletteStrings);

  // The Options that match what's been typed. All of them until something is.
  get #visible() {
    return this.options.filter((option) => this.#isVisible(option));
  }

  #onCloseClick = () => {
    this.close();
  };

  // "input" composes, so it leaves the shadow root as the host's, for anyone
  // fetching results as the user types.
  #onInputInput = () => {
    /* v8 ignore next */
    this.#query = this.#inputElementRef.value?.value ?? '';

    // Back to the first match, which `updated()` sees to.
    this.#options.activeOption = null;
    this.requestUpdate();

    // Once typing pauses, rather than on every keystroke, which would queue
    // up a count for each.
    clearTimeout(this.#announceTimeout);

    this.#announceTimeout = setTimeout(() => {
      const count = this.#visible.length;

      // Its own words for there being none, when it has some. A live region
      // around the slot isn't announced when the slot is filled, so they're
      // told rather than left to one.
      const empty = [...this.querySelectorAll(':scope > [slot="empty"]')]
        .map(({ textContent }) => textContent)
        .join(' ')
        .replaceAll(/\s+/g, ' ')
        .trim();

      // From the input, which is in the modal dialog, rather than the host,
      // which isn't. Safari's VoiceOver didn't speak an announcement made on
      // the host, and live regions, where there's no `ariaNotify()`, have to
      // be in the dialog, since everything outside it is inert.
      if (this.open) {
        announce(count === 0 && empty ? empty : this.resultsLabel(count), {
          source: this.#inputElementRef.value,
        });
      }
    }, announceDelay);
  };

  #onInputKeydown = (event: KeyboardEvent) => {
    // Enter and the arrows belong to an input method while it's composing.
    if (isComposing(event)) {
      return;
    }

    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault(); // Keep the caret where it is

      if (event.key === 'ArrowDown') {
        this.#options.next();
      } else {
        this.#options.previous();
      }

      return;
    }

    if (event.key === 'Enter') {
      event.preventDefault(); // So a form around it isn't submitted

      const active = this.#options.activeOption;

      if (active) {
        this.#run(active);
      }
    }
  };

  #onListboxClick = (event: MouseEvent) => {
    const option = this.options.find((option) => {
      return event.target instanceof Node && option.contains(event.target);
    });

    if (option && !option.disabled) {
      this.#run(option);
    }
  };

  #onListboxMousedown = (event: MouseEvent) => {
    event.preventDefault();
  };

  // From a Keyboard Shortcut in one of its Options, which runs the Option
  // rather than clicking it, so it runs while the palette is closed too.
  #onShortcut = (event: Event) => {
    const { control } = event.target as { control?: unknown };
    const option = this.options.find((option) => option === control);

    if (option) {
      event.preventDefault();
      this.#run(option);
    }
  };

  #isVisible(option: Option) {
    const { filter } = this;

    return this.#query === '' || filter(option, this.#query);
  }

  // Runs an Option: "run" from the Option, so a handler reads the command
  // from `event.target.value` however it was chosen, then a close with its
  // `value` as `returnValue` if the palette is open. A shortcut can run one
  // while it's closed, and then it stays closed and sends no "close", as a
  // native dialog never does while it's closed.
  #run(option: Option) {
    option.dispatchEvent(new Event('run', { bubbles: true, composed: true }));

    if (this.open) {
      this.close(option.value);
    }
  }

  #setState(state: string, isActive: boolean) {
    if (isActive) {
      this.internals.states.add(state);
    } else {
      this.internals.states.delete(state);
    }
  }
}
