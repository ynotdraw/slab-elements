import {
  html,
  LitElement,
  nothing,
  type CSSResultGroup,
  type CSSResultOrNative,
  type PropertyValues,
} from 'lit';
import { property } from 'lit/decorators.js';
import { ifDefined } from 'lit/directives/if-defined.js';
import { createRef, ref } from 'lit/directives/ref.js';
import { styleMap } from 'lit/directives/style-map.js';
import slab from './library/version.js';
import styles from './menu.item.styles.js';

/**
 * A Menu Item with no visual styles. The host is the menu item, so style it
 * directly.
 *
 * Listen for "click" on it to act on it. Its Menu clicks it for Enter and
 * Space, the way a button is clicked from the keyboard, and closes once it
 * has. A disabled Menu Item isn't clicked, again like a button.
 *
 * `type="checkbox"` makes it a `menuitemcheckbox`, which a click checks or
 * unchecks. `type="radio"` makes it a `menuitemradio`, which a click checks,
 * unchecking the other radio Menu Items beside it. Put each set of radios in a
 * Menu Group, so they're named together and kept apart from the rest. Either
 * way, it's checked or unchecked before any "click" listener hears the click,
 * as a native checkbox is, so a listener reads the new `checked`.
 *
 * Give it an `href` and it's a link. A native link covers it, so a click on it
 * is a click on a link: Command-click or Control-click opens a new tab, and a
 * right-click opens the browser's menu for links, except in a Context Menu.
 * Enter and Space click the link too. Its "click" comes first, as a native
 * link's does, so cancel that to stay on the page, such as to route on the
 * client. It's still a `menuitem`, as the APG has it for a link in a menu.
 * `href` is ignored on a checkbox or a radio, on a disabled Menu Item, and on
 * one that opens a submenu.
 *
 * It's never focused. Focus stays on its Menu, which points at the active Menu
 * Item with `aria-activedescendant`.
 *
 * Its Menu sets `:state(active)`. It sets `:state(checked)` and
 * `:state(disabled)` itself. Nothing is drawn for a check: that's a mark a
 * design makes.
 *
 * @attr {boolean} [checked=false] - Whether a checkbox or radio Menu Item is checked. Ignored for any other.
 * @attr {boolean} [disabled=false] - Disables it, as `disabled` does a native control: the user can't focus or use it, and a form control's value isn't submitted.
 * @attr {string} [download] - Downloads what `href` goes to rather than opening it, as a native link's `download`. Its value is the file's name, or leave it empty for the browser to choose one.
 * @attr {string} [href] - The URL it goes to, as a native link's `href`.
 * @attr {string} [label] - Names the Menu Item in place of its text, and is what typeahead matches against.
 * @attr {string} [rel] - How the page it goes to relates to this one, as a native link's `rel`.
 * @attr {string} [target] - Where `href` opens, as a native link's `target`.
 * @attr {'checkbox'|'item'|'radio'} [type='item'] - "checkbox" for an item that's checked and unchecked, "radio" for one that's checked within its Menu Group, or "item".
 *
 * @slot {Element | string} - The label, plus anything else a design puts in a Menu Item
 *
 * @cssstate active - While it's the active one, which the keyboard moves through while focus stays on its container.
 * @cssstate checked - While it's checked.
 * @cssstate disabled - While it's disabled.
 *
 * @readonly
 * @prop {string} text - What the user reads as the Menu Item's name: its label, or its text when it has no label.
 */
export default class MenuItem extends LitElement {
  /**
   * Names the Menu Item in place of its text, and is what typeahead matches
   * against.
   */
  @property({ reflect: true })
  label?: string;

  /**
   * Whether a checkbox or radio Menu Item is checked. Ignored for any other.
   */
  @property({ reflect: true, type: Boolean })
  checked = false;

  @property({ reflect: true, type: Boolean })
  disabled = false;

  /**
   * The URL it goes to, as a native link's `href`.
   */
  @property({ reflect: true })
  href?: string;

  /**
   * Where `href` opens, as a native link's `target`.
   */
  @property({ reflect: true })
  target?: string;

  /**
   * How the page it goes to relates to this one, as a native link's `rel`.
   */
  @property({ reflect: true })
  rel?: string;

  /**
   * Downloads what `href` goes to rather than opening it, as a native link's
   * `download`. Its value is the file's name, or leave it empty for the
   * browser to choose one.
   */
  @property({ reflect: true })
  download?: string;

  @property({ reflect: true, useDefault: true })
  type: 'checkbox' | 'item' | 'radio' = 'item';

  /** @internal Which version of Slab this is, for debugging. Not public API. */
  @property({ reflect: true })
  readonly version: string = slab.version;

  /**
   * What the user reads as the Menu Item's name: its label, or its text when
   * it has no label.
   *
   * @readonly
   */
  get text(): string {
    const text = typeof this.label === 'string' ? this.label : this.textContent;

    return text.replaceAll(/\s+/g, ' ').trim();
  }

  override connectedCallback() {
    super.connectedCallback();

    // ARIA goes on attributes rather than on ElementInternals. Screenreaders
    // read both. But Playwright's role queries and ARIA snapshots, and Axe,
    // only read attributes, which would leave the ARIA untested.
    //
    // Set here as well as on update, so it has a role from the start.
    this.#updateRole();
  }

  override firstUpdated() {
    // Announced rather than left to "slotchange" because a Menu Item whose
    // definition loads after its Menu's upgrades in place, and an upgrade
    // isn't a change to the Menu's child list.
    this.dispatchEvent(new Event('private-connected', { bubbles: true }));
  }

  // Private because it's only meant to be called by ItemsController, which
  // keeps one active Menu Item at a time for a Menu.
  privateSetActive(isActive: boolean) {
    this.#setState('active', isActive);
  }

  override render() {
    // The link covers the Menu Item rather than wrapping what's in it, so the
    // host's own padding is part of it. It's hidden from the accessibility
    // tree because the host is what's there, as a "menuitem", and is named by
    // what's in the slot.
    return html`<slot>
        <!--
          The label, plus anything else a design puts in a Menu Item
          @type {Element | string}
        -->
      </slot>
      ${
        this.#isLink
          ? html`<a
              aria-hidden="true"
              data-test="link"
              download=${ifDefined(this.download)}
              href=${ifDefined(this.href)}
              rel=${ifDefined(this.rel)}
              style=${styleMap({ inset: '0', position: 'absolute' })}
              tabindex="-1"
              target=${ifDefined(this.target)}
              @mousedown=${this.#onLinkMousedown}
              ${ref(this.#linkElementRef)}
            ></a>`
          : nothing
      }`;
  }

  override updated(changes: PropertyValues<this>) {
    if (changes.has('checked') || changes.has('type')) {
      this.#updateRole();
      this.#setState('checked', this.type !== 'item' && this.checked);
    }

    if (changes.has('disabled')) {
      this.setAttribute('aria-disabled', this.disabled ? 'true' : 'false');
      this.#setState('disabled', this.disabled);

      // The Menu moves the active Menu Item off one that's disabled.
      this.dispatchEvent(
        new Event('private-disabled-change', { bubbles: true }),
      );
    }

    if (changes.has('label')) {
      // Removing the attribute sets `label` to `null` rather than back to
      // `undefined`, so it's the type that's checked.
      if (typeof this.label === 'string') {
        this.setAttribute('aria-label', this.label);
      } else {
        this.removeAttribute('aria-label');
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
    this.#internals = this.attachInternals();

    // In the constructor so it's the first listener on the Menu Item, and a
    // consumer's own "click" listeners, added later, are stopped by it. Ones
    // further out never hear it either, the way no one hears a disabled
    // button's click.
    this.addEventListener('click', this.#onClick, { capture: true });
  }

  #internals: ElementInternals;

  #linkElementRef = createRef<HTMLAnchorElement>();

  // One that opens a submenu only opens it, as the APG's menus do. Removing
  // the attribute sets `href` to `null` rather than back to `undefined`, so
  // it's the type that's checked.
  get #isLink() {
    return (
      typeof this.href === 'string' &&
      this.type === 'item' &&
      !this.disabled &&
      this.slot !== 'anchor'
    );
  }

  #onClick = (event: MouseEvent) => {
    if (this.disabled) {
      // Its link is still there when it's disabled just before it's clicked.
      event.preventDefault();
      event.stopImmediatePropagation();

      return;
    }

    const link = this.#linkElementRef.value;
    const isOnLink = Boolean(link && event.composedPath().includes(link));

    // A click that isn't on the link, such as its Menu's for Enter, becomes
    // one that is, so the browser follows the link, and there's one "click"
    // to listen for and to cancel. It keeps the keys that were held, which
    // open a new tab, and the first is canceled, so a link the Menu is in
    // isn't followed too.
    if (link && this.#isLink && !isOnLink) {
      event.preventDefault();
      event.stopImmediatePropagation();

      const click = new MouseEvent('click', {
        altKey: event.altKey,
        bubbles: true,
        cancelable: true,
        composed: true,
        ctrlKey: event.ctrlKey,
        detail: event.detail,
        metaKey: event.metaKey,
        shiftKey: event.shiftKey,
        view: event.view,
      });

      // From the link, for the browser to follow it. Every element has a
      // "click", so it needs no documenting.
      // eslint-disable-next-line slab/event-dispatch-from-this
      link.dispatchEvent(click);

      return;
    }

    // Its link is still there when it stops being one just before it's clicked.
    if (isOnLink && !this.#isLink) {
      event.preventDefault();
    }

    if (this.type === 'checkbox') {
      this.checked = !this.checked;
    } else if (this.type === 'radio' && !this.checked) {
      // The radios beside it, which share its Menu Group or, without one, its
      // Menu.
      for (const sibling of this.parentElement?.children ?? []) {
        if (sibling instanceof MenuItem && sibling.type === 'radio') {
          sibling.checked = false;
        }
      }

      this.checked = true;
    }
  };

  // A link takes focus when it's pressed. Focus stays on the Menu instead,
  // which would close otherwise, before there's a click.
  #onLinkMousedown = (event: MouseEvent) => {
    event.preventDefault();
  };

  #setState(state: string, isActive: boolean) {
    if (isActive) {
      this.#internals.states.add(state);
    } else {
      this.#internals.states.delete(state);
    }
  }

  #updateRole() {
    const role = {
      checkbox: 'menuitemcheckbox',
      item: 'menuitem',
      radio: 'menuitemradio',
    }[this.type];

    this.setAttribute('role', role);

    if (this.type === 'item') {
      this.removeAttribute('aria-checked');
    } else {
      this.setAttribute('aria-checked', this.checked ? 'true' : 'false');
    }
  }
}
