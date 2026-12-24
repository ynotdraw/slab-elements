import { type ReactiveControllerHost } from 'lit';
import announce from './announce.js';

export type ReorderHost = ReactiveControllerHost & HTMLElement;

/**
 * Where a dragged item would go: before or after another.
 */
export type DropPosition = 'after' | 'before';

/**
 * What screenreaders are told when an item is moved, from its label and
 * where it is now among the items it moves among, from 1.
 */
export type MovedAnnouncement = (
  label: string,
  position: number,
  total: number,
) => string;

/**
 * What an item needs for the controller to move it: a Grid List Item, an
 * Option or a Table Row. Each dispatches "move" and sets its states itself,
 * so the manifest lists them on it.
 */
export interface Reorderable extends HTMLElement {
  privateDispatchMove(): void;
  privateSetDropTarget(position: DropPosition | null): void;
  privateSetGrabbed(isGrabbed: boolean): void;
}

export interface ReorderControllerConfig<T extends Reorderable> {
  /**
   * What goes wherever the item goes, in order after it, such as a Table
   * Row's nested rows. Nothing when unset.
   */
  descendantsOf?: (item: T) => T[];

  /**
   * The item a press drags, or nothing when it doesn't drag one, such as a
   * press on a control in a row, or on a disabled item.
   */
  dragItemOf: (event: PointerEvent) => T | undefined;

  /**
   * Focuses what the keyboard would move the item from once it's pressed.
   * The press's default is prevented, so the drag doesn't select text on its
   * way, and that also stops whatever it was on being focused.
   */
  focus: (item: T) => void;

  isEnabled: () => boolean;

  /**
   * What screenreaders are told the item is called.
   */
  labelOf: (item: T) => string;

  movedLabel: () => MovedAnnouncement;

  /**
   * Brings the item into view after the keyboard moves it, rendering it
   * first in a `virtual` list.
   */
  scrollIntoView: (item: T) => void;

  /**
   * The items an item moves among, it included, in order: its siblings.
   */
  siblingsOf: (item: T) => T[];
}

interface Drag<T> {
  item: T;
  pointerId: number;

  // Where it was pressed, until it's moved far enough to be a drag.
  x: number;
  y: number;

  isDragging: boolean;
  drop?: { item: T; position: DropPosition };

  // What shows where it would be dropped.
  marker?: T;
}

/**
 * Lets the user move the items of a list among their siblings: by dragging
 * one, with a mouse or pen, and dropping it before or after another, or with
 * Control or Command and Shift and the up or down arrow key. Touch doesn't
 * drag, so the list can still be scrolled by touch.
 *
 * The item stays where it is in the DOM and its siblings are moved around it,
 * so it keeps focus. It then dispatches "move", and screenreaders are told
 * where it is.
 *
 * The host passes its keys on with `keydown()`, and asks `isClickAfterDrag()`
 * in its click handler, since the press that ends a drag is also a click.
 */
export default class ReorderController<T extends Reorderable> {
  /**
   * Whether a click is the end of a drag, which is then all it is. Asking
   * clears it, so the next click is a click.
   */
  isClickAfterDrag() {
    const isDragged = this.#isDragged;

    this.#isDragged = false;

    return isDragged;
  }

  /**
   * Handles a key that moves `item`, or puts back what's dragged. Returns
   * whether it did, in which case the key is the controller's.
   */
  keydown(event: KeyboardEvent, item: T | undefined) {
    // A drag is put back, as Escape puts back what a native drag carries.
    if (this.#drag?.isDragging && event.key === 'Escape') {
      event.preventDefault(); // So a Dialog it's in doesn't close as well
      this.#endDrag(false);

      return true;
    }

    const isMoveKey =
      (event.ctrlKey || event.metaKey) &&
      event.shiftKey &&
      !event.altKey &&
      (event.key === 'ArrowDown' || event.key === 'ArrowUp');

    if (!isMoveKey || !item || !this.#config.isEnabled()) {
      return false;
    }

    event.preventDefault(); // Prevent page scroll

    const siblings = this.#config.siblingsOf(item);
    const index = siblings.indexOf(item);

    const target = siblings[event.key === 'ArrowUp' ? index - 1 : index + 1];

    if (target) {
      this.#move(item, target, event.key === 'ArrowUp' ? 'before' : 'after');
      this.#config.scrollIntoView(item);
    }

    return true;
  }

  // On the host, which is never moved, so they're added once.
  constructor(host: ReorderHost, config: ReorderControllerConfig<T>) {
    this.#host = host;
    this.#config = config;

    host.addEventListener('lostpointercapture', this.#onLostCapture);
    host.addEventListener('pointerdown', this.#onPointerDown);
    host.addEventListener('pointermove', this.#onPointerMove);
    host.addEventListener('pointerup', this.#onPointerUp);
  }

  #config: ReorderControllerConfig<T>;

  // The item being pressed or dragged.
  #drag?: Drag<T>;

  #host: ReorderHost;

  // Whether the last press was a drag, so the click it ends with isn't taken
  // as one.
  #isDragged = false;

  // After "pointerup" and "pointercancel" both, so a drag the browser takes
  // over still ends.
  #onLostCapture = () => {
    this.#endDrag(true);
  };

  // Not a drag until it moves, so a click is still a click.
  #onPointerDown = (event: PointerEvent) => {
    this.#isDragged = false;

    if (
      !this.#config.isEnabled() ||
      event.button !== 0 ||
      event.pointerType === 'touch'
    ) {
      return;
    }

    const item = this.#config.dragItemOf(event);

    if (!item) {
      return;
    }

    event.preventDefault();
    this.#config.focus(item);

    this.#drag = {
      isDragging: false,
      item,
      pointerId: event.pointerId,
      x: event.clientX,
      y: event.clientY,
    };
  };

  #onPointerMove = (event: PointerEvent) => {
    const drag = this.#drag;

    if (drag?.pointerId !== event.pointerId) {
      return;
    }

    // Far enough to be a drag rather than a shaky click.
    if (
      !drag.isDragging &&
      Math.hypot(event.clientX - drag.x, event.clientY - drag.y) < 4
    ) {
      return;
    }

    if (!drag.isDragging) {
      drag.isDragging = true;
      drag.item.privateSetGrabbed(true);

      // On the host, which is never moved, rather than the item.
      this.#host.setPointerCapture(event.pointerId);
    }

    drag.marker?.privateSetDropTarget(null);
    drag.drop = this.#dropAt(drag.item, event.clientY);
    drag.marker = undefined;

    if (drag.drop) {
      drag.marker = this.#markerOf(drag.drop);
      drag.marker?.privateSetDropTarget(drag.drop.position);
    }
  };

  // A press that didn't move far enough to be a drag.
  #onPointerUp = () => {
    if (!this.#drag?.isDragging) {
      this.#drag = undefined;
    }
  };

  // The item and what goes with it.
  #blockOf(item: T) {
    return [item, ...(this.#config.descendantsOf?.(item) ?? [])];
  }

  // Where a dragged item would go, from the sibling the pointer is over: its
  // top half is before it, and its bottom half after. Above the first, it's
  // before the first, and below the last, after the last. Nowhere when that's
  // on itself, or where it already is.
  #dropAt(dragged: T, y: number): Drag<T>['drop'] {
    const siblings = this.#config.siblingsOf(dragged);

    // A `virtual` list's siblings that aren't rendered have no box, and nor
    // do nested rows in a collapsed one. A sibling's box takes in what goes
    // with it.
    const laidOut = siblings
      .map((item) => ({
        item,
        rects: this.#blockOf(item)
          .map((each) => each.getBoundingClientRect())
          .filter(({ height }) => height > 0),
      }))
      .filter(({ rects }) => rects.length > 0)
      .map(({ item, rects }) => ({
        item,
        rect: {
          bottom: Math.max(...rects.map(({ bottom }) => bottom)),
          top: Math.min(...rects.map(({ top }) => top)),
        },
      }));

    const over = laidOut.find(({ rect }) => y < rect.bottom) ?? laidOut.at(-1);

    // On itself, it goes nowhere. It's always laid out, so it's always
    // somewhere.
    if (!over || over.item === dragged) {
      return undefined;
    }

    const position: DropPosition =
      y < (over.rect.top + over.rect.bottom) / 2 ? 'before' : 'after';

    const index = siblings.indexOf(dragged);
    const to = this.#indexAfterMove(siblings, index, over.item, position);

    return to === index ? undefined : { item: over.item, position };
  }

  // Drops what's dragged, or puts it back when `isDropped` is `false`.
  #endDrag(isDropped: boolean) {
    const drag = this.#drag;

    this.#drag = undefined;

    if (!drag?.isDragging) {
      return;
    }

    this.#isDragged = true;
    drag.item.privateSetGrabbed(false);
    drag.marker?.privateSetDropTarget(null);

    // Released after it's cleared, so "lostpointercapture" has nothing left
    // to drop.
    if (this.#host.hasPointerCapture(drag.pointerId)) {
      this.#host.releasePointerCapture(drag.pointerId);
    }

    if (isDropped && drag.drop) {
      this.#move(drag.item, drag.drop.item, drag.drop.position);
    }
  }

  // Where an item at `index` ends up when it's put before or after `target`.
  #indexAfterMove(
    siblings: T[],
    index: number,
    target: T,
    position: DropPosition,
  ) {
    const targetIndex = siblings.indexOf(target);
    const isBefore = position === 'before';

    if (targetIndex > index) {
      return isBefore ? targetIndex - 1 : targetIndex;
    }

    return isBefore ? targetIndex : targetIndex + 1;
  }

  // Where a drop is shown: on the item it's before, or on the last shown of
  // what goes with the item it's after, so the mark is where it will land.
  #markerOf(drop: NonNullable<Drag<T>['drop']>) {
    if (drop.position === 'before') {
      return drop.item;
    }

    return this.#blockOf(drop.item).findLast(
      (each) => each.getBoundingClientRect().height > 0,
    );
  }

  // The siblings are moved around the item rather than it among them. An
  // element that's moved loses focus, and it may have it.
  #move(item: T, target: T, position: DropPosition) {
    const siblings = this.#config.siblingsOf(item);
    const from = siblings.indexOf(item);
    const to = this.#indexAfterMove(siblings, from, target, position);

    const blocks = siblings.map((sibling) => this.#blockOf(sibling));

    // What goes with the item stays right after it, so the siblings that go
    // after it go after that.
    if (to > from) {
      item.before(...blocks.slice(from + 1, to + 1).flat());
    } else {
      const last = this.#config.descendantsOf?.(item).at(-1) ?? item;

      last.after(...blocks.slice(to, from).flat());
    }

    this.#host.requestUpdate();
    item.privateDispatchMove();

    announce(
      this.#config.movedLabel()(
        this.#config.labelOf(item),
        to + 1,
        siblings.length,
      ),
      { source: this.#host },
    );
  }
}
