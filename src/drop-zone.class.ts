import {
  html,
  type CSSResultGroup,
  type CSSResultOrNative,
  type PropertyValues,
} from 'lit';
import { property } from 'lit/decorators.js';
import { ifDefined } from 'lit/directives/if-defined.js';
import LitElement from './library/lit-element.js';
import slab from './library/version.js';
import required from './library/required.js';
import registry, {
  isAccepted,
  isEffectAllowed,
  type DragType,
} from './library/drag-and-drop.js';
import styles from './drop-zone.styles.js';

/**
 * A Drop Zone with no visual styles: somewhere a Draggable can be dropped,
 * such as a column of a board, a folder, or a trash can.
 *
 * It's dispatched the drag events a native drop target is, as `DragEvent`s:
 * "dragenter" and "dragleave" as a drag comes and goes, "dragover" while it's
 * over it, and "drop" when it's dropped on it. Read what was dropped from the
 * event's `dataTransfer`, with `getData()`, as you would from a native drop.
 * Drop Zone doesn't move anything itself. What a drop means is yours.
 *
 * It takes a drop of what matches `accept`, a comma-separated list of data
 * types, such as "application/x-task" or "text/*", and of anything when it's
 * unset. It's never dropped on while it's `disabled`, or when the drag's
 * `effectAllowed` doesn't allow its `drop-effect`.
 *
 * Drags from outside Slab, such as a link or text from another window, are
 * native drags, and it accepts those the same way, so one "drop" listener
 * covers both. For files, use File Drop.
 *
 * Style it through its part, `:state(droppable)`, which it has while a
 * Draggable it would take is being dragged, and `:state(over)`, which it has
 * while that drag is over it.
 *
 * @attr {string} label - Names it, as a group, and in what screenreaders are told as a Draggable is moved to it with the keyboard.
 * @attr {string} [accept] - The data types it takes a drop of, comma-separated, such as "application/x-task" or "text/*". Anything when unset.
 * @attr {boolean} [disabled=false] - Stops it being dropped on.
 * @attr {'copy'|'link'|'move'} [drop-effect='move'] - What a drop on it does, set as the drag's `dropEffect`, so the Draggable's "dragend" can tell whether to remove what was moved.
 *
 * @slot {Element | string} - What's in it
 *
 * @csspart zone - Holds what's in it
 *
 * @cssstate disabled - While it's disabled.
 * @cssstate droppable - While a Draggable it would take is dragged.
 * @cssstate over - While a drag it would take is over it.
 *
 * @fires {DragEvent} dragenter - When a drag it would take comes over it, as a `DragEvent`.
 * @fires {DragEvent} dragleave - When a drag it would take leaves it, or ends over it without a drop, as a `DragEvent`.
 * @fires {DragEvent} dragover - While a drag it would take is over it, as a `DragEvent`.
 * @fires {DragEvent} drop - When what's dragged is dropped on it, as a `DragEvent`. Read what it is from its `dataTransfer`.
 */
export default class DropZone extends LitElement {
  /**
   * Names it, as a group, and in what screenreaders are told as a Draggable
   * is moved to it with the keyboard.
   */
  @property({ reflect: true })
  @required
  label?: string;

  /**
   * The data types it takes a drop of, comma-separated, such as
   * "application/x-task" or "text/*". Anything when unset.
   */
  @property({ reflect: true })
  accept?: string;

  /**
   * Stops it being dropped on.
   */
  @property({ reflect: true, type: Boolean })
  disabled = false;

  /**
   * What a drop on it does, set as the drag's `dropEffect`, so the
   * Draggable's "dragend" can tell whether to remove what was moved.
   */
  @property({ attribute: 'drop-effect', reflect: true, useDefault: true })
  dropEffect: 'copy' | 'link' | 'move' = 'move';

  /** @internal Which version of Slab this is, for debugging. Not public API. */
  @property({ reflect: true })
  readonly version: string = slab.version;

  override connectedCallback() {
    super.connectedCallback();
    registry().zones.set(this, this.#handle);
  }

  override disconnectedCallback() {
    super.disconnectedCallback();
    registry().zones.delete(this);
    this.#dragDepth = 0;
    this.#setState('droppable', false);
    this.#setState('over', false);
  }

  override render() {
    return html`<div
      aria-label=${ifDefined(this.label)}
      part="zone"
      role="group"
    >
      <!-- Holds what's in it -->
      <slot>
        <!--
          What's in it
          @type {Element | string}
        -->
      </slot>
    </div>`;
  }

  override updated(changes: PropertyValues<this>) {
    if (changes.has('disabled')) {
      this.#setState('disabled', this.disabled);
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

    // Native drags, such as a link from another window. A Draggable's own
    // events come through `#handle` instead.
    this.addEventListener('dragenter', this.#onDragEnterOrOver);
    this.addEventListener('dragover', this.#onDragEnterOrOver);
    this.addEventListener('dragleave', this.#onDragLeave);
    this.addEventListener('drop', this.#onDrop);
  }

  // "dragenter" and "dragleave" fire for every element inside it as a native
  // drag passes over them, so they're counted to tell when the drag has left
  // it altogether.
  #dragDepth = 0;

  #handle = {
    accepts: (dataTransfer: DataTransfer) => {
      return (
        this.#accepts(dataTransfer) &&
        isEffectAllowed(dataTransfer.effectAllowed, this.dropEffect)
      );
    },
    dispatch: (type: DragType, init: DragEventInit) => {
      this.#dispatch(type, init);
    },
    dropEffect: () => this.dropEffect,
    label: () => String(this.label),
    setDroppable: (isDroppable: boolean) => {
      this.#setState('droppable', isDroppable);
    },
  };

  #internals = this.attachInternals();

  #onDragEnterOrOver = (event: DragEvent) => {
    if (
      registry().isDragging ||
      !event.dataTransfer ||
      !this.#accepts(event.dataTransfer)
    ) {
      return;
    }

    // Canceled to say it takes the drop, as a native drop target does.
    event.preventDefault();
    event.dataTransfer.dropEffect = this.dropEffect;

    if (event.type === 'dragenter') {
      this.#dragDepth += 1;
      this.#setState('over', true);
    }
  };

  #onDragLeave = () => {
    if (registry().isDragging) {
      return;
    }

    this.#dragDepth = Math.max(0, this.#dragDepth - 1);

    if (this.#dragDepth === 0) {
      this.#setState('over', false);
    }
  };

  #onDrop = (event: DragEvent) => {
    if (registry().isDragging) {
      return;
    }

    this.#dragDepth = 0;
    this.#setState('over', false);

    // So the browser doesn't also open what was dropped, as it would a link.
    event.preventDefault();
  };

  // A native drag's `effectAllowed` is left to the browser, which holds its
  // drop to it.
  #accepts(dataTransfer: DataTransfer) {
    return !this.disabled && isAccepted(this.accept, dataTransfer);
  }

  // Each with its own name, so the manifest finds them.
  #dispatch(type: DragType, init: DragEventInit) {
    const options = { ...init, bubbles: true, composed: true };

    switch (type) {
      case 'dragenter': {
        this.#setState('over', true);

        this.dispatchEvent(
          new DragEvent('dragenter', { ...options, cancelable: true }),
        );

        break;
      }
      case 'dragleave': {
        this.#setState('over', false);
        this.dispatchEvent(new DragEvent('dragleave', options));
        break;
      }
      case 'dragover': {
        this.dispatchEvent(
          new DragEvent('dragover', { ...options, cancelable: true }),
        );

        break;
      }
      case 'drop': {
        this.#setState('over', false);

        this.dispatchEvent(
          new DragEvent('drop', { ...options, cancelable: true }),
        );

        break;
      }
    }
  }

  #setState(name: string, isOn: boolean) {
    if (isOn) {
      this.#internals.states.add(name);
    } else {
      this.#internals.states.delete(name);
    }
  }
}
