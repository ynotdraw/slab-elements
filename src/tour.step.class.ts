import { html, type CSSResultGroup, type CSSResultOrNative } from 'lit';
import { property } from 'lit/decorators.js';
import LitElement from './library/lit-element.js';
import type { PopupAlign, PopupPlacement } from './library/popup-position.js';
import slab from './library/version.js';
import styles from './tour.step.styles.js';

/**
 * A step of a Tour, with no visual styles. Its content is what the Tour's
 * popup shows while it's the current step. The host is that content, so
 * style it directly.
 *
 * `anchor` is the `id` of the element the step points at, the way the
 * `anchor` attribute proposed for HTML names an element by its `id`. Set
 * `anchorElement` instead for an element an `id` can't reach, such as one in
 * a shadow root. A step without one, such as a welcome, opens in the middle
 * of the viewport.
 *
 * `placement`, `align` and `offset` put the Tour's popup beside the step's
 * anchor, as they put a Popover beside its own.
 *
 * Its Tour sets `hidden` on it while it isn't the current step.
 *
 * @attr {PopupAlign} [align='center'] - How the popup lines up with the anchor: by their start edges, their centers, or their end edges. Above or below its anchor, "start" is the left in a left-to-right page and the right in a right-to-left one. Beside it, it's the top.
 * @attr {string} [anchor] - The `id` of the element the step points at. Without one, or when there's no such element, the step opens in the middle of the viewport.
 * @attr {string} [label] - The step's title, shown at the top of the Tour's dialog while this is the current step, and its name. The Tour's own `label` names the dialog otherwise.
 * @attr {number} [offset=0] - How many pixels farther from the anchor the popup sits, on top of any margin on the Tour's `::part(popover)`.
 * @attr {PopupPlacement} [placement='bottom'] - The side of the anchor the popup opens on, when there's room. It flips when there isn't.
 *
 * @slot {Element | string} - The step's content
 *
 * @prop {Element | null} anchorElement - The element the step points at: the one set here, or else the one `anchor` names, looked up in the step's own document or shadow root. `null` when there's neither.
 */
export default class TourStep extends LitElement {
  /**
   * How the popup lines up with the anchor: by their start edges, their
   * centers, or their end edges. Above or below its anchor, "start" is the
   * left in a left-to-right page and the right in a right-to-left one. Beside
   * it, it's the top.
   */
  @property({ reflect: true, useDefault: true })
  align: PopupAlign = 'center';

  /**
   * The `id` of the element the step points at. Without one, or when there's
   * no such element, the step opens in the middle of the viewport.
   */
  @property({ reflect: true })
  anchor?: string;

  /**
   * The step's title, shown at the top of the Tour's dialog while this is
   * the current step, and its name. The Tour's own `label` names the dialog
   * otherwise.
   */
  @property({ reflect: true })
  label?: string;

  /**
   * How many pixels farther from the anchor the popup sits, on top of any
   * margin on the Tour's `::part(popover)`.
   */
  @property({ reflect: true, type: Number, useDefault: true })
  offset = 0;

  /**
   * The side of the anchor the popup opens on, when there's room. It flips
   * when there isn't.
   */
  @property({ reflect: true, useDefault: true })
  placement: PopupPlacement = 'bottom';

  /** @internal Which version of Slab this is, for debugging. Not public API. */
  @property({ reflect: true })
  readonly version: string = slab.version;

  /**
   * The element the step points at: the one set here, or else the one
   * `anchor` names, looked up in the step's own document or shadow root.
   * `null` when there's neither.
   *
   * @default null
   */
  @property({ attribute: false })
  get anchorElement(): Element | null {
    if (this.#anchorElement) {
      return this.#anchorElement;
    }

    // A step that isn't in a document or a shadow root is its own root,
    // which has nothing to look an `id` up in.
    const root = this.getRootNode();

    return this.anchor && 'getElementById' in root
      ? // Rather than `querySelector()`, which would need the `id` escaped.
        // eslint-disable-next-line unicorn/prefer-query-selector
        (root as NonElementParentNode).getElementById(this.anchor)
      : null;
  }

  set anchorElement(element: Element | null) {
    const old = this.#anchorElement;
    this.#anchorElement = element;
    this.requestUpdate('anchorElement', old);
  }

  override render() {
    return html`<slot>
      <!--
        The step's content
        @type {Element | string}
      -->
    </slot>`;
  }

  // So its Tour knows of it once it's defined, which may be after the Tour
  // is, and moves its popup when the step it's showing changes where it
  // points.
  override updated() {
    this.dispatchEvent(new Event('private-step-change', { bubbles: true }));
  }

  // Functional styles go in here rather than in `styles`, so a subclass that
  // sets its own `styles` keeps them.
  protected static override finalizeStyles(
    subclassStyles: CSSResultGroup = [],
  ): CSSResultOrNative[] {
    return super.finalizeStyles([styles, subclassStyles]);
  }

  #anchorElement: Element | null = null;
}
