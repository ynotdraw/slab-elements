import {
  html,
  nothing,
  type CSSResultGroup,
  type CSSResultOrNative,
  type TemplateResult,
} from 'lit';
import { property, state } from 'lit/decorators.js';
import { repeat } from 'lit/directives/repeat.js';
import LitElement from './library/lit-element.js';
import { MutationObserver, ResizeObserver } from './library/browser-classes.js';
import slab from './library/version.js';
import StringsController, {
  tableOfContentsStrings,
} from './library/strings.js';
import styles from './table-of-contents.styles.js';

interface Node {
  children: Node[];
  index: number;
}

const headings = 'h1, h2, h3, h4, h5, h6, [role=heading]';

// The level of the heading a link's target is, or starts with, as a
// screenreader would announce it. `undefined` when there's no heading.
function levelOf(target: Element): number | undefined {
  const heading = target.matches(headings)
    ? target
    : target.querySelector(headings);

  if (!heading) {
    return undefined;
  }

  // A heading role with no `aria-level` is level 2, as ARIA says.
  return (
    Number(heading.getAttribute('aria-level')) ||
    Number(heading.localName.slice(1)) ||
    2
  );
}

// The nearest ancestor that scrolls vertically, or `undefined` for the
// viewport. One whose `overflow` is set but that doesn't overflow, as an
// `overflow-x: auto` article's doesn't, moves with the page rather than
// scrolling, so it doesn't count.
function scrollerOf(target: Element): Element | undefined {
  let element = target.parentElement;

  while (element && element !== document.body) {
    const { overflowY } = getComputedStyle(element);

    if (
      (overflowY === 'auto' || overflowY === 'scroll') &&
      element.scrollHeight > element.clientHeight
    ) {
      return element;
    }

    element = element.parentElement;
  }

  return undefined;
}

/**
 * A table of contents with no visual styles: a `<nav>` around an `<ol>` of the
 * links slotted into it, which marks the link to the section being read.
 *
 * Slot a link to each section, such as `<a href="#install">Install</a>`. Each
 * gets an `<li>` of its own, through the `slot` attribute, which Table of
 * Contents sets. Links to a heading of a lower level, such as an `<h3>` after
 * an `<h2>`, are nested in an `<ol>` in the item before them, so the list
 * follows the page's outline.
 *
 * As the page scrolls, the link to the section being read gets
 * `aria-current="true"` and its item `::part(current)`. That's the last
 * section whose top has scrolled up to the top of its scroller, where
 * following its link puts it, so it takes `scroll-padding-top` and
 * `scroll-margin-top` into account. Once the scroller is scrolled to its end,
 * it's the section the URL points to if that's in view, or else the last one
 * in view, so a short last section still gets its turn.
 *
 * Its list also sets `scroll-target-group: auto`, so where CSS scroll spying is
 * supported, the browser matches its own pick of the current link with
 * `:target-current` as well. That's a progressive enhancement:
 * `aria-current` is set in every browser.
 *
 * @attr {string} [label] - Names the navigation. "On this page" in English when unset.
 *
 * @slot {Element} - The links, each to a section of the page, in order
 *
 * @csspart current - The current link's list item, as well as item
 * @csspart item - Each link's list item
 * @csspart list - The links
 * @csspart nav - The navigation
 * @csspart sublist - The links nested in an item, to the sections within its section
 *
 * @fires {Event} currentchange - When the link to the section being read changes, as the page scrolls, so `current` is another link or `null`.
 *
 * @readonly
 * @prop {Element | null} current - The link to the section being read, which has `aria-current="true"`, or `null`, as when the page is scrolled above its first section.
 *
 * @readonly
 * @prop {Element[]} items - The slotted links, in order.
 */
export default class TableOfContents extends LitElement {
  /**
   * Names the navigation. "On this page" in English when unset.
   */
  @property({ reflect: true })
  label?: string;

  /** @internal Which version of Slab this is, for debugging. Not public API. */
  @property({ reflect: true })
  readonly version: string = slab.version;

  get current(): Element | null {
    return this.#current ?? null;
  }

  // Children rather than what's slotted, since each child is in a slot of its
  // own.
  get items(): Element[] {
    return [...this.children];
  }

  override connectedCallback() {
    super.connectedCallback();

    // Every scroll, the page's or an element's, since sections can be in a
    // scroller of their own. "scroll" doesn't bubble, but it can be captured.
    document.addEventListener('scroll', this.#onScroll, {
      capture: true,
      passive: true,
    });

    globalThis.addEventListener('resize', this.#onScroll);

    // The section the URL points to can change which is current once the
    // page is scrolled to its end, even when following its link didn't
    // scroll it.
    globalThis.addEventListener('hashchange', this.#onScroll);

    // A removed or reordered child changes no slot's assignment that the
    // default slot would hear, so the children are watched directly, and so
    // are their `href`s.
    this.#mutationObserver.observe(this, {
      attributeFilter: ['href'],
      childList: true,
      subtree: true,
    });

    // Content that grows or shrinks, such as an image that loads, moves the
    // sections without a scroll.
    this.#resizeObserver.observe(document.documentElement);

    this.#assign();
  }

  override disconnectedCallback() {
    super.disconnectedCallback();
    document.removeEventListener('scroll', this.#onScroll, { capture: true });
    globalThis.removeEventListener('resize', this.#onScroll);
    globalThis.removeEventListener('hashchange', this.#onScroll);
    this.#mutationObserver.disconnect();
    this.#resizeObserver.disconnect();
    cancelAnimationFrame(this.#frame);
    this.#frame = 0;
  }

  override render() {
    return html`<nav
      aria-label=${this.label ?? this.#strings.value.tableOfContents}
      part="nav"
    >
      <!-- The navigation -->
      ${this.#renderList(this.#tree, 'list')}

      <!-- Hears elements added without a slot, so they can be given one -->
      <slot @slotchange=${this.#onSlotChange}>
        <!--
          The links, each to a section of the page, in order
          @type {Element}
        -->
      </slot>
    </nav>`;
  }

  // Functional styles go in here rather than in `styles`, so a subclass that
  // sets its own `styles` keeps them.
  protected static override finalizeStyles(
    subclassStyles: CSSResultGroup = [],
  ): CSSResultOrNative[] {
    return super.finalizeStyles([styles, subclassStyles]);
  }

  // Each link's heading level, in order, from which the lists are nested.
  @state()
  private levels: number[] = [];

  // The link given `aria-current` by Table of Contents.
  #current?: Element;

  #frame = 0;

  #mutationObserver = new MutationObserver(() => {
    this.#assign();
  });

  #resizeObserver = new ResizeObserver(() => {
    this.#schedule();
  });

  #strings = new StringsController(this, tableOfContentsStrings);

  // The links, nested by level: a link goes in the list of the nearest link
  // before it whose level is lower.
  get #tree(): Node[] {
    const tree: Node[] = [];
    const ancestors: { level: number; node: Node }[] = [];

    for (const [index, level] of this.levels.entries()) {
      while ((ancestors.at(-1)?.level ?? 0) >= level) {
        ancestors.pop();
      }

      const node: Node = { children: [], index: index };

      (ancestors.at(-1)?.node.children ?? tree).push(node);
      ancestors.push({ level: level, node: node });
    }

    return tree;
  }

  #onScroll = () => {
    this.#schedule();
  };

  #onSlotChange = () => {
    this.#assign();
  };

  // Puts each child in a slot of its own, in order, then finds the current
  // one.
  #assign() {
    for (const [index, item] of this.items.entries()) {
      const name = `item-${index}`;

      if (item.slot !== name) {
        item.slot = name;

        // Which list item is `::part(current)` goes by the link's place.
        this.requestUpdate();
      }
    }

    this.#update();
  }

  // The index of the section being read, or -1.
  #currentIndex(targets: (Element | null)[]): number {
    const first = targets.find((target) => target !== null);

    if (!first) {
      return -1;
    }

    const { bottom, isAtEnd, line, top } = this.#measure(scrollerOf(first));
    const inView: number[] = [];
    let reached = -1;

    for (const [index, target] of targets.entries()) {
      if (target) {
        const rect = target.getBoundingClientRect();

        const margin = Number.parseFloat(
          getComputedStyle(target).scrollMarginTop,
        );

        // A pixel's leeway, since following a link can leave its section a
        // fraction of one short.
        if (rect.top - margin <= line + 1) {
          reached = index;
        }

        if (rect.bottom > top && rect.top < bottom) {
          inView.push(index);
        }
      }
    }

    if (isAtEnd) {
      const pointedTo = targets.findIndex((target) =>
        target?.matches(':target'),
      );

      return inView.includes(pointedTo)
        ? pointedTo
        : (inView.at(-1) ?? reached);
    }

    // Above the first section, the first one in view is the one about to be
    // read.
    return reached > -1 ? reached : (inView[0] ?? -1);
  }

  // The scroller's box, as far as the sections are concerned: where its top
  // is once its `scroll-padding-top` is taken off, where its bottom is, and
  // whether it's been scrolled to its end.
  #measure(scroller: Element | undefined) {
    const box = scroller ?? document.documentElement;
    const top = scroller ? box.getBoundingClientRect().top + box.clientTop : 0;
    const { scrollPaddingTop } = getComputedStyle(box);
    const padding = Number.parseFloat(scrollPaddingTop) || 0;

    return {
      bottom: top + box.clientHeight,

      // Scrolled and with no further to go. One that can't scroll at all
      // isn't, so its sections are taken in order as usual.
      isAtEnd:
        box.scrollTop > 0 &&
        box.scrollTop + box.clientHeight >= box.scrollHeight - 1,

      line:
        top +
        (scrollPaddingTop.endsWith('%')
          ? (padding / 100) * box.clientHeight
          : padding),

      top,
    };
  }

  #renderList(nodes: Node[], part: string): TemplateResult {
    return html`<ol part=${part}>
      <!--
        The links
        @part list - The links
        @part sublist - The links nested in an item, to the sections within its section
      -->
      ${repeat(
        nodes,
        ({ index }) => index,
        ({ children, index }) =>
          html`<li
            part=${
              this.items[index] === this.#current ? 'item current' : 'item'
            }
          >
            <!--
              Each link's list item
              @part item - Each link's list item
              @part current - The current link's list item, as well as item
            -->
            <slot name="item-${index}">
              <!--
                One of the links, put here by Table of Contents
                @type {Element}
                @ignore
              -->
            </slot>
            ${children.length > 0 ? this.#renderList(children, 'sublist') : nothing}
          </li>`,
      )}
    </ol>`;
  }

  // Once a frame at most, however many scrolls there are.
  #schedule() {
    this.#frame ||= requestAnimationFrame(() => {
      this.#frame = 0;
      this.#update();
    });
  }

  // The section a link goes to, if it's on this page.
  #targetOf(item: Element): Element | null {
    if (
      !(item instanceof HTMLAnchorElement) ||
      !item.hash ||
      item.origin + item.pathname + item.search !==
        location.origin + location.pathname + location.search
    ) {
      return null;
    }

    let id: string;

    try {
      id = decodeURIComponent(item.hash.slice(1));
    } catch {
      // A malformed escape, such as a bare "%", which no id can match as it's
      // decoded.
      return null;
    }

    // Its root rather than the document, so it works in a shadow root too.
    return (this.getRootNode() as Document | ShadowRoot).querySelector(
      `#${CSS.escape(id)}`,
    );
  }

  // Finds each link's section, nests the links by their sections' headings,
  // and marks the link to the section being read.
  #update() {
    const items = this.items;

    const targets = items.map((item) => {
      const target = this.#targetOf(item);

      // A hidden section, such as one in a closed `<details>`, can't be read.
      return target && target.getClientRects().length > 0 ? target : null;
    });

    // A link without a heading is at the top level.
    const known = targets.map((target) => target && levelOf(target));

    const top = Math.min(...known.filter((level) => typeof level === 'number'));

    const levels = known.map((level) => level ?? top);

    if (levels.join(',') !== this.levels.join(',')) {
      this.levels = levels;
    }

    const index = this.#currentIndex(targets);
    const current = items[index];

    if (current !== this.#current) {
      this.#current?.removeAttribute('aria-current');
      current?.setAttribute('aria-current', 'true');
      this.#current = current;
      this.requestUpdate();

      this.dispatchEvent(
        new Event('currentchange', { bubbles: true, composed: true }),
      );
    }
  }
}
