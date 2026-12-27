import {
  html,
  type CSSResultGroup,
  type CSSResultOrNative,
  type PropertyValues,
} from 'lit';
import { property } from 'lit/decorators.js';
import { createRef, ref } from 'lit/directives/ref.js';
import LitElement from './library/lit-element.js';
import slab from './library/version.js';
import announce from './library/announce.js';
import required from './library/required.js';
import StringsController, { draggableStrings } from './library/strings.js';
import registry, {
  createDataTransfer,
  type DropZoneHandle,
} from './library/drag-and-drop.js';
import styles from './draggable.styles.js';

type OverAnnouncement = (
  label: string,
  target: string,
  position: number,
  total: number,
) => string;

interface Target {
  element: HTMLElement;
  handle: DropZoneHandle;
}

interface Drag {
  dataTransfer: DataTransfer;
  over?: Target;

  // Only a pointer's.
  pointerId?: number;
  x: number;
  y: number;

  // The Drop Zones that take it, in the order they're in the page.
  targets: Target[];
}

interface Press {
  pointerId: number;
  x: number;
  y: number;
}

interface Point {
  clientX: number;
  clientY: number;
  screenX: number;
  screenY: number;
}

// How far, in pixels, a pointer goes before a press is a drag, so a click on
// the handle isn't one.
const threshold = 4;

/**
 * A Draggable with no visual styles: something the user drags onto a Drop
 * Zone, by its handle or with the keyboard, such as a card onto a column or a
 * file onto a folder.
 *
 * It has a handle, a `<button>`. Drag it and the Draggable follows the
 * pointer, by its `translate`, until it's dropped. Or press Space or Enter on
 * it to pick the Draggable up, the arrow keys to move it between the Drop
 * Zones that take it, Space or Enter to drop it, and Escape to cancel. Moving
 * focus away cancels as well.
 *
 * It dispatches the drag events a native drag does, as `DragEvent`s with a
 * `DataTransfer`, whichever way it's dragged: "dragstart" on it, then
 * "dragenter", "dragover", "dragleave" and "drop" on Drop Zones, then
 * "dragend" on it. Set what's dragged in "dragstart", with the event's
 * `dataTransfer.setData()`, as you would natively. It starts out with its
 * `label` as "text/plain". Cancel "dragstart" to stop the drag.
 *
 * Neither it nor a Drop Zone moves anything. Do what a drop means in the Drop
 * Zone's "drop". "dragend"'s `dataTransfer.dropEffect` is the Drop Zone's
 * `drop-effect` when it was dropped, and "none" when it wasn't.
 *
 * Screenreaders are told what happens as it's picked up, moved, dropped or
 * canceled, such as "Pour over Done, 2 of 3". Change what they're told with
 * `grabbedLabel`, `overLabel`, `droppedLabel`, `canceledLabel` and
 * `noDropZonesLabel`.
 *
 * Style it through its parts and `:state(grabbed)`, which it has while it's
 * picked up or dragged.
 *
 * @attr {string} label - Names it, in its handle's name, in what screenreaders are told as it moves, and as the "text/plain" it starts out carrying.
 * @attr {boolean} [disabled=false] - Stops it being dragged, and disables its handle.
 * @attr {string} [handle-label] - Names the handle. "Drag" and `label` in English when unset.
 * @attr {string} [instructions-label] - Describes the handle to screenreaders. "Press Space to pick it up…" in English when unset.
 *
 * @slot {Element | string} - Its content
 * @slot {Element | string} [handle] - Shown in the handle, such as a grip icon
 *
 * @csspart content - Holds the content
 * @csspart handle - The button that drags it
 *
 * @cssstate grabbed - While it's picked up or dragged.
 *
 * @fires {DragEvent} dragend - When the drag ends, as a `DragEvent`, dropped or not. Its `dataTransfer.dropEffect` is the Drop Zone's `drop-effect` when it was dropped, and "none" when it wasn't.
 * @fires {DragEvent} dragstart - When a drag starts, as a `DragEvent`. Set what's dragged with its `dataTransfer.setData()`, or cancel it to stop the drag.
 *
 * @prop {(label: string) => string} canceledLabel - What screenreaders are told when a drag is canceled, from its label. "Drag canceled…" in English when unset.
 * @prop {(label: string, target: string) => string} droppedLabel - What screenreaders are told when it's dropped, from its label and the Drop Zone's. "Pour dropped on Done" and so on in English when unset.
 * @prop {(label: string) => string} grabbedLabel - What screenreaders are told when it's picked up with the keyboard, from its label. "Pour picked up" and so on in English when unset.
 * @prop {(label: string) => string} noDropZonesLabel - What screenreaders are told when it's picked up with the keyboard and no Drop Zone takes it, from its label. "Nowhere to drop Pour" and so on in English when unset.
 * @prop {OverAnnouncement} overLabel - What screenreaders are told when it's moved to a Drop Zone with the keyboard, from its label, the Drop Zone's, and where that is among the ones that take it, from 1. "Pour over Done, 2 of 3" and so on in English when unset.
 */
export default class Draggable extends LitElement {
  /**
   * Names it, in its handle's name, in what screenreaders are told as it
   * moves, and as the "text/plain" it starts out carrying.
   */
  @property({ reflect: true })
  @required
  label?: string;

  /**
   * What screenreaders are told when a drag is canceled, from its label.
   * "Drag canceled…" in English when unset.
   */
  @property({ attribute: false })
  canceledLabel: (label: string) => string = (label) =>
    this.#strings.value.draggableCanceled(label);

  /**
   * Stops it being dragged, and disables its handle.
   */
  @property({ reflect: true, type: Boolean })
  disabled = false;

  /**
   * What screenreaders are told when it's dropped, from its label and the
   * Drop Zone's. "Pour dropped on Done" and so on in English when unset.
   */
  @property({ attribute: false })
  droppedLabel: (label: string, target: string) => string = (label, target) =>
    this.#strings.value.draggableDropped(label, target);

  /**
   * What screenreaders are told when it's picked up with the keyboard, from
   * its label. "Pour picked up" and so on in English when unset.
   */
  @property({ attribute: false })
  grabbedLabel: (label: string) => string = (label) =>
    this.#strings.value.draggableGrabbed(label);

  /**
   * Names the handle. "Drag" and `label` in English when unset.
   */
  @property({ attribute: 'handle-label', reflect: true })
  handleLabel?: string;

  /**
   * Describes the handle to screenreaders. "Press Space to pick it up…" in
   * English when unset.
   */
  @property({ attribute: 'instructions-label', reflect: true })
  instructionsLabel?: string;

  /**
   * What screenreaders are told when it's picked up with the keyboard and no
   * Drop Zone takes it, from its label. "Nowhere to drop Pour" and so on in
   * English when unset.
   */
  @property({ attribute: false })
  noDropZonesLabel: (label: string) => string = (label) =>
    this.#strings.value.draggableNoDropZones(label);

  /**
   * What screenreaders are told when it's moved to a Drop Zone with the
   * keyboard, from its label, the Drop Zone's, and where that is among the
   * ones that take it, from 1. "Pour over Done, 2 of 3" and so on in English
   * when unset.
   */
  @property({ attribute: false })
  overLabel: OverAnnouncement = (...arguments_) =>
    this.#strings.value.draggableOver(...arguments_);

  /** @internal Which version of Slab this is, for debugging. Not public API. */
  @property({ reflect: true })
  readonly version: string = slab.version;

  override disconnectedCallback() {
    super.disconnectedCallback();

    // Removed while it's dragged, so there's nothing left to drop.
    if (this.#drag) {
      this.#end(this.#drag, false);
    }

    this.#press = undefined;
  }

  override firstUpdated() {
    // Its own sheet, after its others, holds where a pointer has dragged it,
    // so it can change on every move without an update. The page's styles
    // for the host still win over it, so `translate: none` there keeps it in
    // place.
    const sheet = new CSSStyleSheet();
    sheet.replaceSync(':host(:state(grabbed)) {}');

    const rule = sheet.cssRules[0];

    if (this.shadowRoot && rule instanceof CSSStyleRule) {
      this.shadowRoot.adoptedStyleSheets = [
        ...this.shadowRoot.adoptedStyleSheets,
        sheet,
      ];

      this.#translateRule = rule;
    }
  }

  override render() {
    // The handle's keys and pointer are listened for on it, and the pointer's
    // moves on the host, which is what has the pointer captured.
    return html`<button
        aria-describedby="instructions"
        aria-label=${
          this.handleLabel ??
          this.#strings.value.draggableHandle(String(this.label))
        }
        aria-pressed=${this.#isGrabbed ? 'true' : 'false'}
        ?disabled=${this.disabled}
        part="handle"
        type="button"
        @focusout=${this.#onHandleFocusout}
        @keydown=${this.#onHandleKeydown}
        @pointerdown=${this.#onHandlePointerDown}
        @touchstart=${this.#onHandleTouchstart}
        ${ref(this.#handleElementRef)}
      >
        <!-- The button that drags it -->
        <slot name="handle">
          <!--
            Shown in the handle, such as a grip icon
            @type {Element | string}
          -->
        </slot>
      </button>

      <span hidden id="instructions"
        >${
          this.instructionsLabel ?? this.#strings.value.draggableInstructions
        }</span
      >

      <div part="content">
        <!-- Holds the content -->
        <slot>
          <!--
            Its content
            @type {Element | string}
          -->
        </slot>
      </div>`;
  }

  override updated(changes: PropertyValues<this>) {
    if (changes.has('disabled') && this.disabled && this.#drag) {
      this.#end(this.#drag, false);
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

    this.addEventListener('lostpointercapture', this.#onLostPointerCapture);
    this.addEventListener('pointermove', this.#onPointerMove);
  }

  #drag?: Drag;

  #handleElementRef = createRef<HTMLButtonElement>();

  #internals = this.attachInternals();

  // A press on the handle that hasn't gone far enough to be a drag yet.
  #press?: Press;

  #strings = new StringsController(this, draggableStrings);

  #translateRule?: CSSStyleRule;

  get #isGrabbed() {
    return this.#internals.states.has('grabbed');
  }

  // Focus stays on the handle through a drag with the keyboard, so this is
  // only ever the user leaving. A pointer's drag focuses the handle too, but
  // ends by the pointer.
  #onHandleFocusout = () => {
    if (this.#drag && this.#drag.pointerId === undefined) {
      this.#end(this.#drag, false);
    }
  };

  #onHandleKeydown = (event: KeyboardEvent) => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) {
      return;
    }

    const drag = this.#drag;

    if (!drag) {
      if (event.key === ' ' || event.key === 'Enter') {
        // So the handle isn't clicked as well.
        event.preventDefault();
        this.#pickUp();
      }

      return;
    }

    // A pointer's drag has its own pointer to drop with, and Escape is the
    // only key it takes. It's ended before the capture is released, so
    // "lostpointercapture" has nothing left to drop.
    if (drag.pointerId !== undefined) {
      if (event.key === 'Escape') {
        event.preventDefault();
        this.#end(drag, false);
        this.releasePointerCapture(drag.pointerId);
      }

      return;
    }

    const index = drag.over ? drag.targets.indexOf(drag.over) : -1;
    const last = drag.targets.length - 1;

    const to =
      event.key === 'ArrowUp' || event.key === 'ArrowLeft'
        ? Math.max(0, index - 1)
        : event.key === 'ArrowDown' || event.key === 'ArrowRight'
          ? Math.min(last, index + 1)
          : event.key === 'Home'
            ? 0
            : event.key === 'End'
              ? last
              : undefined;

    if (to !== undefined) {
      // So the page doesn't scroll as well.
      event.preventDefault();

      const target = drag.targets.at(to);

      if (target && to !== index) {
        this.#moveTo(drag, target);
      }

      return;
    }

    if (event.key === ' ' || event.key === 'Enter') {
      event.preventDefault();
      this.#end(drag, true);
    } else if (event.key === 'Escape') {
      // So a Dialog it's in doesn't close as well.
      event.preventDefault();
      this.#end(drag, false);
    }
  };

  #onHandlePointerDown = (event: PointerEvent) => {
    if (event.button !== 0 || this.#drag || this.disabled) {
      return;
    }

    // So the drag doesn't select text on its way. That also stops the handle
    // being focused, so it's focused here instead, so Escape can cancel.
    event.preventDefault();
    this.#handleElementRef.value?.focus({ preventScroll: true });

    // On the host, so the capture outlives the handle's being rendered again.
    this.setPointerCapture(event.pointerId);

    this.#press = {
      pointerId: event.pointerId,
      x: event.clientX,
      y: event.clientY,
    };
  };

  // iOS Safari can scroll the page during a drag despite `touch-action:
  // none`, unless the touch itself is canceled.
  #onHandleTouchstart = (event: TouchEvent) => {
    event.preventDefault();
  };

  // After "pointerup" and "pointercancel" both, so a drag the browser takes
  // over still ends.
  #onLostPointerCapture = (event: PointerEvent) => {
    if (this.#press?.pointerId === event.pointerId) {
      this.#press = undefined;
    }

    if (this.#drag?.pointerId === event.pointerId) {
      this.#end(this.#drag, true);
    }
  };

  #onPointerMove = (event: PointerEvent) => {
    const press = this.#press;

    if (press?.pointerId === event.pointerId) {
      if (
        Math.hypot(event.clientX - press.x, event.clientY - press.y) < threshold
      ) {
        return;
      }

      this.#press = undefined;

      if (!this.#start({ point: event, press })) {
        this.releasePointerCapture(event.pointerId);
        return;
      }
    }

    const drag = this.#drag;

    if (drag?.pointerId !== event.pointerId) {
      return;
    }

    this.#translateRule?.style.setProperty(
      'translate',
      `${event.clientX - drag.x}px ${event.clientY - drag.y}px`,
    );

    const target = this.#targetAt(drag, event.clientX, event.clientY);

    if (target === drag.over) {
      target?.handle.dispatch('dragover', this.#init(drag, event));
    } else {
      this.#enter(drag, target, event);
    }
  };

  #announce(message: string) {
    announce(message, { source: this });
  }

  // Ends the drag, dropped on what it's over when `isDrop` and it's over
  // something, and canceled when not.
  #end(drag: Drag, isDrop: boolean) {
    // First, since a "drop" listener may well move it, and a move is a
    // disconnect.
    this.#drag = undefined;

    const isKeyboard = drag.pointerId === undefined;
    const label = String(this.label);
    const over = drag.over;
    const init = this.#init(drag);

    if (isDrop && over) {
      drag.dataTransfer.dropEffect = over.handle.dropEffect();
      over.handle.dispatch('drop', init);
      this.#announce(this.droppedLabel(label, over.handle.label()));
    } else {
      drag.dataTransfer.dropEffect = 'none';
      over?.handle.dispatch('dragleave', init);

      // A drop of a pointer's on nothing isn't a cancel the user chose, but
      // it's the same to them: nothing happened.
      this.#announce(this.canceledLabel(label));
    }

    for (const { handle } of drag.targets) {
      handle.setDroppable(false);
    }

    this.#translateRule?.style.removeProperty('translate');
    this.#setGrabbed(false);

    this.dispatchEvent(
      new DragEvent('dragend', {
        ...init,
        bubbles: true,
        composed: true,
      }),
    );

    registry().isDragging = false;

    // A "drop" listener that moved it took focus from its handle, which
    // the user was on, so it's put back.
    if (
      isDrop &&
      isKeyboard &&
      this.isConnected &&
      !this.matches(':focus-within') &&
      document.activeElement === document.body
    ) {
      this.#handleElementRef.value?.focus();
    }
  }

  // Leaves what it's over, if anything, for `target`, as a native drag does:
  // "dragenter" on the new one, then "dragleave" on the old, then "dragover"
  // on the new.
  #enter(drag: Drag, target: Target | undefined, point?: Point) {
    const init = this.#init(drag, point);
    const old = drag.over;

    drag.over = target;

    if (target) {
      drag.dataTransfer.dropEffect = target.handle.dropEffect();
      target.handle.dispatch('dragenter', init);
    }

    old?.handle.dispatch('dragleave', init);
    target?.handle.dispatch('dragover', init);
  }

  #init(drag: Drag, point?: Point): DragEventInit {
    return {
      clientX: point?.clientX ?? 0,
      clientY: point?.clientY ?? 0,
      dataTransfer: drag.dataTransfer,
      screenX: point?.screenX ?? 0,
      screenY: point?.screenY ?? 0,
    };
  }

  #moveTo(drag: Drag, target: Target) {
    this.#enter(drag, target);

    target.element.scrollIntoView({ block: 'nearest', inline: 'nearest' });

    this.#announce(
      this.overLabel(
        String(this.label),
        target.handle.label(),
        drag.targets.indexOf(target) + 1,
        drag.targets.length,
      ),
    );
  }

  #pickUp() {
    const drag = this.#start();

    if (!drag) {
      return;
    }

    const label = String(this.label);

    // The first that it isn't in already, since that's where it's going.
    const [first] = drag.targets;

    if (!first) {
      this.#drag = undefined;
      this.#setGrabbed(false);
      drag.dataTransfer.dropEffect = 'none';

      this.dispatchEvent(
        new DragEvent('dragend', {
          ...this.#init(drag),
          bubbles: true,
          composed: true,
        }),
      );

      registry().isDragging = false;
      this.#announce(this.noDropZonesLabel(label));
      return;
    }

    this.#announce(this.grabbedLabel(label));

    this.#moveTo(
      drag,
      drag.targets.find(({ element }) => !element.contains(this)) ?? first,
    );
  }

  #setGrabbed(isGrabbed: boolean) {
    if (isGrabbed) {
      this.#internals.states.add('grabbed');
    } else {
      this.#internals.states.delete('grabbed');
    }

    // `aria-pressed` follows it.
    this.requestUpdate();
  }

  // Dispatches "dragstart", and starts the drag when it isn't canceled. A
  // pointer's starts where the press did. Returns the drag, if it started.
  #start({ point, press }: { point?: Point; press?: Press } = {}):
    Drag | undefined {
    const dataTransfer = createDataTransfer();
    dataTransfer.setData('text/plain', String(this.label));

    const zones = registry();

    // Before "dragstart", so a Drop Zone's own listeners leave the events
    // to this from the start.
    zones.isDragging = true;

    const isStarted = this.dispatchEvent(
      new DragEvent('dragstart', {
        bubbles: true,
        cancelable: true,
        clientX: point?.clientX ?? 0,
        clientY: point?.clientY ?? 0,
        composed: true,
        dataTransfer,
        screenX: point?.screenX ?? 0,
        screenY: point?.screenY ?? 0,
      }),
    );

    if (!isStarted) {
      zones.isDragging = false;
      return;
    }

    // What's dragged is known only once "dragstart" has set it.
    const targets = [...zones.zones]
      .filter(([element, handle]) => {
        return element.isConnected && handle.accepts(dataTransfer);
      })
      .map(([element, handle]) => ({ element, handle }))
      .toSorted((a, b) => {
        return a.element.compareDocumentPosition(b.element) &
          Node.DOCUMENT_POSITION_FOLLOWING
          ? -1
          : 1;
      });

    for (const { handle } of targets) {
      handle.setDroppable(true);
    }

    const drag = {
      dataTransfer,
      pointerId: press?.pointerId,
      targets,
      x: press?.x ?? 0,
      y: press?.y ?? 0,
    };

    this.#drag = drag;
    this.#setGrabbed(true);

    return drag;
  }

  // The innermost Drop Zone under the pointer that takes it, by the
  // smallest, since one inside another is smaller than it.
  #targetAt(drag: Drag, x: number, y: number) {
    let found: Target | undefined;
    let foundArea = Infinity;

    for (const target of drag.targets) {
      const { bottom, height, left, right, top, width } =
        target.element.getBoundingClientRect();

      if (
        x >= left &&
        x < right &&
        y >= top &&
        y < bottom &&
        width * height < foundArea
      ) {
        found = target;
        foundArea = width * height;
      }
    }

    return found;
  }
}
