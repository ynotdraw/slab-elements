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

  /**
   * How a touch drags: from the press, by a handle that doesn't scroll the
   * page, or after the item is pressed and held, so a swipe across the items
   * still scrolls.
   */
  touch: 'handle' | 'hold';
}

interface Drag<T> {
  item: T;
  pointerId: number;

  // Where it was pressed, until it's moved far enough to be a drag.
  x: number;
  y: number;

  isDragging: boolean;
  drop?: { item: T; position: DropPosition };

  // A touch that has to be held before it drags, and what's waiting for it.
  isHold: boolean;
  timeout?: ReturnType<typeof setTimeout>;
}

// How long a touch is held before it drags, as long as a long press is on
// iOS and Android.
const holdDelay = 500;

// How far a held touch can wander before it's taken as a swipe.
const holdSlop = 10;

/**
 * Lets the user move the items of a list among their siblings: by dragging
 * one and dropping it before or after another, or with Control or Command and
 * Shift and the up or down arrow key. A touch drags from a handle at once, or
 * from an item once it's held, so a swipe still scrolls.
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

    host.addEventListener('contextmenu', this.#onHeldTouch);
    host.addEventListener('lostpointercapture', this.#onLostCapture);
    host.addEventListener('pointercancel', this.#onPointerCancel);
    host.addEventListener('pointerdown', this.#onPointerDown);
    host.addEventListener('pointermove', this.#onPointerMove);
    host.addEventListener('pointerup', this.#onPointerUp);
    host.addEventListener('selectstart', this.#onHeldTouch);

    // Not passive, so a touch that drags doesn't scroll the page as well.
    // Safari on iOS scrolls despite `touch-action` unless it's canceled.
    host.addEventListener('touchmove', this.#onTouchMove, { passive: false });
  }

  #config: ReorderControllerConfig<T>;

  // The item being pressed or dragged.
  #drag?: Drag<T>;

  #host: ReorderHost;

  // Whether the last press was a drag, so the click it ends with isn't taken
  // as one.
  #isDragged = false;

  // A held touch would otherwise select the item's text, or open the
  // browser's menu, rather than drag.
  #onHeldTouch = (event: Event) => {
    if (this.#drag?.isHold) {
      event.preventDefault();
    }
  };

  // After "pointerup", so a drag ends with a drop.
  #onLostCapture = () => {
    this.#endDrag(true);
  };

  // The browser took the pointer over, to scroll or zoom. Before
  // "lostpointercapture", so what's dragged is put back rather than dropped.
  #onPointerCancel = () => {
    this.#endDrag(false);
  };

  // Not a drag until it moves, or until a touch is held, so a click is still
  // a click and a swipe still scrolls. The default of a press that isn't a
  // held touch is prevented, so the drag doesn't select text on its way,
  // which also stops it focusing what it's on, so that's done here.
  #onPointerDown = (event: PointerEvent) => {
    this.#isDragged = false;

    if (!this.#config.isEnabled() || event.button !== 0) {
      return;
    }

    const item = this.#config.dragItemOf(event);

    if (!item) {
      return;
    }

    const isHold =
      event.pointerType === 'touch' && this.#config.touch === 'hold';

    const drag: Drag<T> = {
      isDragging: false,
      isHold,
      item,
      pointerId: event.pointerId,
      x: event.clientX,
      y: event.clientY,
    };

    this.#drag = drag;

    if (isHold) {
      drag.timeout = setTimeout(() => {
        this.#config.focus(item);
        this.#startDrag(drag);
      }, holdDelay);
    } else {
      event.preventDefault();
      this.#config.focus(item);
    }
  };

  #onPointerMove = (event: PointerEvent) => {
    const drag = this.#drag;

    if (drag?.pointerId !== event.pointerId) {
      return;
    }

    if (!drag.isDragging) {
      const distance = Math.hypot(
        event.clientX - drag.x,
        event.clientY - drag.y,
      );

      // A held touch that wanders before it's held long enough is a swipe.
      if (drag.isHold) {
        if (distance >= holdSlop) {
          this.#endDrag(false);
        }

        return;
      }

      // Far enough to be a drag rather than a shaky click.
      if (distance < 4) {
        return;
      }

      this.#startDrag(drag);
    }

    drag.drop?.item.privateSetDropTarget(null);
    drag.drop = this.#dropAt(drag.item, event.clientY);
    drag.drop?.item.privateSetDropTarget(drag.drop.position);
  };

  // A press that didn't move far enough, or wasn't held long enough, to be a
  // drag.
  #onPointerUp = () => {
    if (!this.#drag?.isDragging) {
      this.#endDrag(false);
    }
  };

  #onTouchMove = (event: TouchEvent) => {
    const drag = this.#drag;

    if (drag && (drag.isDragging || !drag.isHold)) {
      event.preventDefault();
    }
  };

  // Where a dragged item would go, from the sibling the pointer is over: its
  // top half is before it, and its bottom half after. Above the first, it's
  // before the first, and below the last, after the last. Nowhere when that's
  // on itself, or where it already is.
  #dropAt(dragged: T, y: number): Drag<T>['drop'] {
    const siblings = this.#config.siblingsOf(dragged);

    // A `virtual` list's siblings that aren't rendered have no box.
    const laidOut = siblings
      .map((item) => ({ item, rect: item.getBoundingClientRect() }))
      .filter(({ rect }) => rect.height > 0);

    const over = laidOut.find(({ rect }) => y < rect.bottom) ?? laidOut.at(-1);

    // On itself, it goes nowhere. It's always laid out, so it's always
    // somewhere.
    if (!over || over.item === dragged) {
      return undefined;
    }

    const position: DropPosition =
      y < over.rect.top + over.rect.height / 2 ? 'before' : 'after';

    const index = siblings.indexOf(dragged);
    const to = this.#indexAfterMove(siblings, index, over.item, position);

    return to === index ? undefined : { item: over.item, position };
  }

  // Drops what's dragged, or puts it back when `isDropped` is `false`.
  #endDrag(isDropped: boolean) {
    const drag = this.#drag;

    this.#drag = undefined;
    clearTimeout(drag?.timeout);

    if (!drag?.isDragging) {
      return;
    }

    this.#isDragged = true;
    drag.item.privateSetGrabbed(false);
    drag.drop?.item.privateSetDropTarget(null);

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

  // The siblings are moved around the item rather than it among them. An
  // element that's moved loses focus, and it may have it.
  #move(item: T, target: T, position: DropPosition) {
    const siblings = this.#config.siblingsOf(item);
    const from = siblings.indexOf(item);
    const to = this.#indexAfterMove(siblings, from, target, position);

    if (to > from) {
      item.before(...siblings.slice(from + 1, to + 1));
    } else {
      item.after(...siblings.slice(to, from));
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

  // Picks the item up, by the pointer that pressed it.
  #startDrag(drag: Drag<T>) {
    drag.isDragging = true;
    drag.item.privateSetGrabbed(true);

    // On the host, which is never moved, rather than the item.
    this.#host.setPointerCapture(drag.pointerId);
  }
}
