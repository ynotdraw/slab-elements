import {
  html,
  nothing,
  type CSSResultGroup,
  type CSSResultOrNative,
  type PropertyValues,
} from 'lit';
import { property, state } from 'lit/decorators.js';
import { live } from 'lit/directives/live.js';
import { createRef, ref } from 'lit/directives/ref.js';
import LitElement from './library/lit-element.js';
import { CSSStyleSheet, ResizeObserver } from './library/browser-classes.js';
import slab from './library/version.js';
import announce from './library/announce.js';
import StringsController, {
  tableColumnHeaderStrings,
} from './library/strings.js';
import isDragging from './library/is-dragging.js';
import styles from './table.column-header.styles.js';

/**
 * A Table Column Header with no visual styles: a `[role=columnheader]` that
 * names its column, in a Table Head's row.
 *
 * With `sortable`, its content is a `<button>`. Clicking it sorts the column
 * ascending, or descending when it's already ascending, sets `sort` and
 * dispatches "sort". Its Table sets every other Column Header's `sort` to
 * "none", so only one column is sorted at a time, and screenreaders are told
 * how it's sorted now.
 *
 * Sorting the rows is yours: on "sort", put the Table Body's rows in the order
 * `sort` says. Slab doesn't move them, so a framework that renders the rows
 * stays in charge of them.
 *
 * `aria-sort` follows `sort`, and is left off while it's "none", since only the
 * sorted column should have it. Set `sort` yourself for a Table that starts out
 * sorted.
 *
 * With `resizable`, it ends with a resizer that's dragged, or moved with the
 * keyboard, to set its column's `width` in pixels, between `min-width` and
 * `max-width`. Inside the resizer is a visually hidden range input, which is
 * what's focused and what a screenreader reads, named "Resize" and the
 * column's name. Left and Right make the column narrower and wider by 10
 * pixels, swapped in a right-to-left Table, Up and Down do the same, and Home
 * and End make it `min-width` and `max-width`. It dispatches "resize" as the
 * width changes, and "resizeend" when the user lets go of the resizer or of a
 * key. Laid out as a table's columns are, a column can't be narrower than its
 * longest word, or than content that doesn't wrap.
 *
 * Style it through its parts and `:state(ascending)`, `:state(descending)`,
 * `:state(resizable)`, `:state(resizing)` and `:state(sortable)`. Give the
 * resizer a size, since it has none of its own, and set `width` rather than a
 * CSS width on a resizable Column Header, as a CSS width wins over it.
 *
 * @attr {number} [max-width] - The widest the user can make the column, in pixels, when `resizable`.
 * @attr {number} [min-width=50] - The narrowest the user can make the column, in pixels, when `resizable`.
 * @attr {boolean} [resizable=false] - Ends the Column Header with a resizer that's dragged, or moved with the keyboard, to set the column's `width`.
 * @attr {'ascending'|'descending'|'none'} [sort='none'] - How the column is sorted. Sets `aria-sort`.
 * @attr {boolean} [sortable=false] - Makes the Column Header a button that sorts the column.
 * @attr {number} [width] - The column's width, in pixels, which the user sets with the resizer of a `resizable` Column Header. It's always between `min-width` and `max-width`. The column takes the width its content needs when unset.
 *
 * @slot {Element | string} - The column's name
 * @slot {Element | string} [sort-indicator] - Shown after the name in a sortable Column Header, such as an arrow, and hidden from screenreaders
 *
 * @csspart focus-visible - The resizer while its input has visible focus
 * @csspart label - Holds the name in a sortable Column Header
 * @csspart resizer - Dragged to resize the column, at the end of a resizable Column Header
 * @csspart sort-button - The button in a sortable Column Header
 * @csspart sort-indicator - Holds the sort indicator in a sortable Column Header, hidden from screenreaders
 *
 * @cssstate ascending - While the table is sorted by it, ascending.
 * @cssstate descending - While the table is sorted by it, descending.
 * @cssstate resizable - While it's `resizable`.
 * @cssstate resizing - While the user drags its resizer.
 * @cssstate sortable - While it's `sortable`.
 *
 * @fires {Event} resize - As the user changes its column's `width` with the resizer. Setting `width` from code doesn't dispatch it.
 * @fires {Event} resizeend - When the user lets go of the resizer, or of a key that resized the column, having changed its `width`. Save the width here.
 * @fires {Event} sort - When the user presses the button to sort by its column. Set `sort` in your handler.
 *
 * @prop {(column: string) => string} resizeLabel - Names the resizer of a `resizable` Column Header, from the column's name. "Resize" and the name in English when unset.
 * @prop {(column: string, sort: 'ascending' | 'descending') => string} sortedLabel - What screenreaders are told when the user sorts the column, from its name and `sort`. "Sorted by", the name and the direction in English when unset.
 * @prop {(width: number) => string} widthLabel - What screenreaders are told the resizer's value is, from the column's width in pixels. The width and "pixels" in English when unset.
 */
export default class TableColumnHeader extends LitElement {
  /**
   * The widest the user can make the column, in pixels, when `resizable`.
   */
  @property({ attribute: 'max-width', reflect: true, type: Number })
  maxWidth?: number;

  /**
   * The narrowest the user can make the column, in pixels, when `resizable`.
   */
  @property({
    attribute: 'min-width',
    reflect: true,
    type: Number,
    useDefault: true,
  })
  minWidth = 50;

  /**
   * Ends the Column Header with a resizer that's dragged, or moved with the
   * keyboard, to set the column's `width`.
   */
  @property({ reflect: true, type: Boolean })
  resizable = false;

  /**
   * Names the resizer of a `resizable` Column Header, from the column's name.
   * "Resize" and the name in English when unset.
   */
  @property({ attribute: false })
  resizeLabel: (column: string) => string = (column) =>
    this.#strings.value.tableResizeColumn(column);

  /**
   * How the column is sorted. Sets `aria-sort`.
   */
  @property({ reflect: true, useDefault: true })
  sort: 'ascending' | 'descending' | 'none' = 'none';

  /**
   * Makes the Column Header a button that sorts the column.
   */
  @property({ reflect: true, type: Boolean })
  sortable = false;

  /**
   * What screenreaders are told when the user sorts the column, from its
   * name and `sort`. "Sorted by", the name and the direction in English when
   * unset.
   */
  @property({ attribute: false })
  sortedLabel: (column: string, sort: 'ascending' | 'descending') => string = (
    column,
    sort,
  ) => this.#strings.value.tableSorted(column, sort);

  /** @internal Which version of Slab this is, for debugging. Not public API. */
  @property({ reflect: true })
  readonly version: string = slab.version;

  /**
   * The column's width, in pixels, which the user sets with the resizer of a
   * `resizable` Column Header. It's always between `min-width` and
   * `max-width`. The column takes the width its content needs when unset.
   */
  @property({ reflect: true, type: Number })
  width?: number;

  /**
   * What screenreaders are told the resizer's value is, from the column's
   * width in pixels. The width and "pixels" in English when unset.
   */
  @property({ attribute: false })
  widthLabel: (width: number) => string = (width) =>
    this.#strings.value.tableColumnWidth(width);

  override connectedCallback() {
    super.connectedCallback();
    this.#resizeObserver.observe(this);

    // ARIA goes on attributes rather than on ElementInternals. Screenreaders
    // read both. But Playwright's role queries and ARIA snapshots, and Axe,
    // only read attributes, which would leave the ARIA untested.
    this.setAttribute('role', 'columnheader');
  }

  protected override createRenderRoot() {
    const root = super.createRenderRoot() as ShadowRoot;

    root.adoptedStyleSheets = [...root.adoptedStyleSheets, this.#widthSheet];

    return root;
  }

  override disconnectedCallback() {
    super.disconnectedCallback();
    this.#resizeObserver.disconnect();
  }

  override render() {
    if (!this.sortable) {
      return html`<slot
          @slotchange=${this.#onSlotChange}
          ${ref(this.#slotElementRef)}
        >
          <!--
            The column's name
            @type {Element | string}
          -->
        </slot>
        ${this.#renderResizer()}`;
    }

    return html`<button
        part="sort-button"
        type="button"
        @click=${this.#onClick}
      >
        <!-- The button in a sortable Column Header -->
        <span part="label">
          <!-- Holds the name in a sortable Column Header -->
          <slot @slotchange=${this.#onSlotChange} ${ref(this.#slotElementRef)}>
            <!--
            The column's name
            @type {Element | string}
            @ignore
          -->
          </slot>
        </span>

        <span aria-hidden="true" part="sort-indicator">
          <!-- Holds the sort indicator in a sortable Column Header, hidden from screenreaders -->
          <slot name="sort-indicator">
            <!--
            Shown after the name in a sortable Column Header, such as an arrow, and hidden from screenreaders
            @type {Element | string}
          -->
          </slot>
        </span>
      </button>
      ${this.#renderResizer()}`;
  }

  override updated(changes: PropertyValues<this>) {
    if (changes.has('sort')) {
      if (this.sort === 'none') {
        this.removeAttribute('aria-sort');
      } else {
        this.setAttribute('aria-sort', this.sort);
      }

      this.#setState('ascending', this.sort === 'ascending');
      this.#setState('descending', this.sort === 'descending');
    }

    if (changes.has('sortable')) {
      this.#setState('sortable', this.sortable);
    }

    if (changes.has('resizable')) {
      this.#setState('resizable', this.resizable);
    }

    this.#updateLabel();

    if (changes.has('width')) {
      // In its own style sheet rather than its `style` attribute, which is
      // yours. Border to border, as it's measured.
      this.#widthSheet.replaceSync(
        this.width === undefined
          ? ''
          : `:host { box-sizing: border-box; width: ${this.width}px; }`,
      );
    }
  }

  // Kept between `min-width` and `max-width` before rendering, so `width` is
  // never outside them, whichever is set first.
  override willUpdate() {
    if (this.width !== undefined) {
      this.width = this.#clamp(this.width);
    }
  }

  // Functional styles go in here rather than in `styles`, so a subclass that
  // sets its own `styles` keeps them.
  protected static override finalizeStyles(
    subclassStyles: CSSResultGroup = [],
  ): CSSResultOrNative[] {
    return super.finalizeStyles([styles, subclassStyles]);
  }

  // Whether the resizer's input has focus that's visible, for the resizer's
  // `focus-visible` part. The resizer isn't focused itself, so it can't match
  // `:focus-visible`.
  @state()
  private isResizerFocusVisible = false;

  // Its width as it's laid out, in pixels, for the resizer's value. That's
  // `width`, unless its content makes it wider.
  @state()
  private renderedWidth?: number;

  // Where a drag started, along the Column Header, its width then, and
  // `width` then.
  #drag?: {
    pointerId: number;
    position: number;
    width: number;
    startWidth?: number;
  };

  #inputElementRef = createRef<HTMLInputElement>();

  #internals = this.attachInternals();

  // Whether `#onPointerDown()` is focusing the input, so the resizer doesn't
  // get a focus ring from a press.
  #isFocusingByPointer = false;

  // The `aria-label` it gave itself, which is its column's name, while it's
  // resizable.
  #ownLabel?: string;

  #resizeObserver = new ResizeObserver(() => {
    this.renderedWidth = this.#measure();
  });

  #resizerElementRef = createRef<HTMLDivElement>();

  #slotElementRef = createRef<HTMLSlotElement>();

  #strings = new StringsController(this, tableColumnHeaderStrings);

  #widthSheet = new CSSStyleSheet();

  // The name is the default slot's text, not the sort indicator's. A slot
  // leaves out comments, which frameworks often render among the text.
  get #column() {
    return (this.#slotElementRef.value?.assignedNodes({ flatten: true }) ?? [])
      .map((node) => node.textContent)
      .join('')
      .trim();
  }

  get #isRtl() {
    return getComputedStyle(this).direction === 'rtl';
  }

  #onClick = () => {
    const sort = this.sort === 'ascending' ? 'descending' : 'ascending';

    this.sort = sort;

    // Its Table hears this first and sets every other Column Header's `sort`
    // to "none", so "sort"'s listeners find only this column sorted.
    this.dispatchEvent(new Event('private-sort', { bubbles: true }));
    this.dispatchEvent(new Event('sort', { bubbles: true, composed: true }));

    announce(this.sortedLabel(this.#column, sort), { source: this });
  };

  // Only from a screenreader, such as one on a phone after a swipe up or down:
  // the arrow keys are handled in "keydown", and the input is hidden from the
  // pointer. Each is a step taken and let go of, like a key, so it reports
  // "resizeend" as well.
  #onInput = (event: Event) => {
    // "input" composes, so it would escape the Column Header.
    event.stopPropagation();

    const input = event.target as HTMLInputElement;

    if (this.#resizeTo(Number(input.value))) {
      this.#dispatchResizeEnd();
    }

    // Rendered again even when nothing changed, so the input goes back to the
    // width it's kept to.
    this.requestUpdate();
  };

  #onInputBlur = () => {
    this.isResizerFocusVisible = false;
  };

  // Not when a press focused it, as a ring on a resizer that's being dragged
  // would only get in the way.
  #onInputFocus = (event: FocusEvent) => {
    this.isResizerFocusVisible =
      !this.#isFocusingByPointer &&
      (event.target as HTMLInputElement).matches(':focus-visible');
  };

  #onKeydown = (event: KeyboardEvent) => {
    const step = 10;
    const width = this.#measure();

    // Left and Right move the resizer that way. In a right-to-left Table it's
    // on the column's left, so Left makes it wider.
    const inlineStep = this.#isRtl ? -step : step;

    const widths: Partial<Record<string, number>> = {
      ArrowDown: width - step,
      ArrowLeft: width - inlineStep,
      ArrowRight: width + inlineStep,
      ArrowUp: width + step,
      End: this.maxWidth,
      Home: this.minWidth,
    };

    if (!(event.key in widths) && !['PageDown', 'PageUp'].includes(event.key)) {
      return;
    }

    // So the page doesn't scroll, and the input doesn't move itself as well,
    // as it would on Page Up and Page Down, which the resizer leaves alone.
    event.preventDefault();

    const target = widths[event.key];

    if (target !== undefined && this.#resizeTo(target)) {
      this.#dispatchResizeEnd();
    }
  };

  // After "pointerup" and "pointercancel" both, so a drag the browser takes
  // over, such as to scroll, still ends.
  #onLostPointerCapture = (event: PointerEvent) => {
    if (event.pointerId !== this.#drag?.pointerId) {
      return;
    }

    const isChanged = this.#drag.startWidth !== this.width;

    this.#drag = undefined;
    this.#setState('resizing', false);

    if (isChanged) {
      this.#dispatchResizeEnd();
    }
  };

  #onPointerDown = (event: PointerEvent) => {
    // One drag at a time, so a second finger doesn't take over the first's.
    if (
      event.button !== 0 ||
      isDragging(this.#resizerElementRef.value, this.#drag?.pointerId)
    ) {
      return;
    }

    // So the drag doesn't select text on its way. That also stops the input
    // being focused, so it's focused here instead, so the keyboard picks up
    // where the pointer leaves off.
    event.preventDefault();

    this.#resizerElementRef.value?.setPointerCapture(event.pointerId);
    this.#isFocusingByPointer = true;
    this.#inputElementRef.value?.focus({ preventScroll: true });
    this.#isFocusingByPointer = false;

    this.#drag = {
      pointerId: event.pointerId,
      position: event.clientX,
      startWidth: this.width,
      width: this.#measure(),
    };

    this.#setState('resizing', true);
  };

  #onPointerMove = (event: PointerEvent) => {
    if (event.pointerId !== this.#drag?.pointerId) {
      return;
    }

    const distance = event.clientX - this.#drag.position;

    // The resizer is on the column's left in a right-to-left Table, so
    // dragging it left makes the column wider.
    this.#resizeTo(this.#drag.width + (this.#isRtl ? -distance : distance));
  };

  // So the resizer's name follows the column's.
  #onSlotChange = () => {
    this.requestUpdate();
  };

  // Safari on iOS can still scroll the page while the resizer is dragged,
  // despite `touch-action: none`. A touch whose "touchstart" is canceled never
  // scrolls, and canceling it leaves pointer events alone.
  #onTouchStart = (event: TouchEvent) => {
    event.preventDefault();
  };

  #clamp(width: number) {
    return Math.min(Math.max(width, this.minWidth), this.maxWidth ?? Infinity);
  }

  #dispatchResizeEnd() {
    this.dispatchEvent(
      new Event('resizeend', { bubbles: true, composed: true }),
    );
  }

  #measure() {
    return Math.round(this.getBoundingClientRect().width);
  }

  #renderResizer() {
    if (!this.resizable) {
      return nothing;
    }

    // ARIA goes on attributes rather than on ElementInternals. Screenreaders
    // read both. But Playwright's role queries and ARIA snapshots, and Axe,
    // only read attributes, which would leave the ARIA untested.
    //
    // The resizer has no `role` or `aria-value*`. Its range input is a slider
    // to the platform already, as React Aria's resizer is, which is what
    // screenreaders on phones know how to adjust. It moves side to side, so
    // it's horizontal. Its value is the width the column is laid out at,
    // which content can make wider than `width`. A range input snaps its
    // value to its `step`, so `aria-valuetext` says what the width actually
    // is. It has no maximum without `max-width`, so its maximum is the largest
    // safe one, as React Aria's is.
    const width = this.renderedWidth ?? this.width ?? this.minWidth;

    return html`<div
      part=${this.isResizerFocusVisible ? 'resizer focus-visible' : 'resizer'}
      @lostpointercapture=${this.#onLostPointerCapture}
      @pointerdown=${this.#onPointerDown}
      @pointermove=${this.#onPointerMove}
      @touchstart=${this.#onTouchStart}
      ${ref(this.#resizerElementRef)}
    >
      <!--
        @part resizer - Dragged to resize the column, at the end of a resizable Column Header
        @part focus-visible - The resizer while its input has visible focus
      -->
      <input
        aria-label=${this.resizeLabel(this.#column)}
        aria-orientation="horizontal"
        aria-valuetext=${this.widthLabel(width)}
        max=${this.maxWidth ?? Number.MAX_SAFE_INTEGER}
        min=${this.minWidth}
        step="10"
        type="range"
        .value=${live(String(width))}
        @blur=${this.#onInputBlur}
        @focus=${this.#onInputFocus}
        @input=${this.#onInput}
        @keydown=${this.#onKeydown}
        ${ref(this.#inputElementRef)}
      />
    </div>`;
  }

  // Sets `width` and reports "resize" if that changed it. A caller that
  // commits the change reports "resizeend" as well.
  #resizeTo(width: number) {
    const clamped = this.#clamp(Math.round(width));

    if (clamped === this.width) {
      return false;
    }

    this.width = clamped;
    this.dispatchEvent(new Event('resize', { bubbles: true, composed: true }));

    return true;
  }

  #setState(state: string, isActive: boolean) {
    if (isActive) {
      this.#internals.states.add(state);
    } else {
      this.#internals.states.delete(state);
    }
  }

  // A columnheader is named from its content, and its resizer's input is in
  // it. Browsers name it from the input's value too, as they do a control in
  // a `<label>`, so screenreaders would read "Slab 120 pixels" on each Cell in
  // the column. So a resizable Column Header is named from its text with
  // `aria-label`, unless you've named it yourself.
  #updateLabel() {
    const isOwn =
      this.#ownLabel !== undefined &&
      this.getAttribute('aria-label') === this.#ownLabel;

    if (
      !isOwn &&
      (this.hasAttribute('aria-label') || this.hasAttribute('aria-labelledby'))
    ) {
      this.#ownLabel = undefined;

      return;
    }

    const column = this.#column;

    if (this.resizable && column) {
      this.#ownLabel = column;
      this.setAttribute('aria-label', column);
    } else if (isOwn) {
      this.#ownLabel = undefined;
      this.removeAttribute('aria-label');
    }
  }
}
