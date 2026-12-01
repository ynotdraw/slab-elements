// What Draggable and Drop Zone share: the Drop Zones on the page, and whether a
// Draggable is being dragged.
//
// A Draggable doesn't use the browser's own drag and drop. Firefox won't start
// one from a `<button>`, which its handle is, and not every touch browser has
// it. So it follows the pointer, or the keyboard, itself, and dispatches the
// same `DragEvent`s a native drag would, with a `DataTransfer` of its own,
// on the Drop Zones it finds here.
//
// Kept under a registered symbol rather than in this module, so more than one
// copy of this module on a page shares it.

const key = Symbol.for('slab.drag-and-drop');

export type DropEffect = 'copy' | 'link' | 'move';

export type DragType = 'dragenter' | 'dragleave' | 'dragover' | 'drop';

// What a Drop Zone gives Draggable, rather than public methods.
export interface DropZoneHandle {
  accepts: (dataTransfer: DataTransfer) => boolean;
  dispatch: (type: DragType, init: DragEventInit) => void;
  dropEffect: () => DropEffect;
  label: () => string;
  setDroppable: (isDroppable: boolean) => void;
}

interface Registry {
  // While a Draggable is dragged, Drop Zones leave the drag events they get to
  // it, since it's the one dispatching them.
  isDragging: boolean;
  zones: Map<HTMLElement, DropZoneHandle>;
}

// A `DataTransfer` made with `new` ignores `effectAllowed` and `dropEffect`
// outside a native drag, so this makes one that keeps its own, starting where
// a native drag's do. The class is made on the first call rather than when
// the module loads, since a server, which imports a module to render it, has
// no `DataTransfer`.
let DragDataTransfer: (new () => DataTransfer) | undefined;

export function createDataTransfer(): DataTransfer {
  DragDataTransfer ??= class extends DataTransfer {
    override get dropEffect(): DataTransfer['dropEffect'] {
      return this.#dropEffect;
    }

    override set dropEffect(value: DataTransfer['dropEffect']) {
      if (['copy', 'link', 'move', 'none'].includes(value)) {
        this.#dropEffect = value;
      }
    }

    override get effectAllowed(): DataTransfer['effectAllowed'] {
      return this.#effectAllowed;
    }

    override set effectAllowed(value: DataTransfer['effectAllowed']) {
      if (
        [
          'all',
          'copy',
          'copyLink',
          'copyMove',
          'link',
          'linkMove',
          'move',
          'none',
          'uninitialized',
        ].includes(value)
      ) {
        this.#effectAllowed = value;
      }
    }

    #dropEffect: DataTransfer['dropEffect'] = 'none';

    #effectAllowed: DataTransfer['effectAllowed'] = 'uninitialized';
  };

  return new DragDataTransfer();
}

const holder = globalThis as typeof globalThis & { [key]?: Registry };

export default function registry(): Registry {
  holder[key] ??= { isDragging: false, zones: new Map() };
  return holder[key];
}

// `accept` is a comma-separated list of data types, as an `<input
// type="file">`'s is of file types, where "text/*" is every type that starts
// with "text/". Types are case-insensitive, as a `DataTransfer`'s are.
// Without it, anything is accepted.
export function isAccepted(
  accept: string | undefined,
  dataTransfer: DataTransfer,
): boolean {
  const tokens = (accept ?? '')
    .split(',')
    .map((token) => token.trim().toLowerCase())
    .filter(Boolean);

  if (tokens.length === 0) {
    return true;
  }

  const types = [...dataTransfer.types].map((type) => type.toLowerCase());

  return tokens.some((token) => {
    return token.endsWith('/*')
      ? types.some((type) => type.startsWith(token.slice(0, -1)))
      : types.includes(token);
  });
}

// Whether a drag's `effectAllowed` allows a drop with this effect, as a browser
// decides it. "uninitialized" is a drag that didn't set it, which allows all.
export function isEffectAllowed(
  effectAllowed: DataTransfer['effectAllowed'],
  dropEffect: DropEffect,
): boolean {
  return (
    effectAllowed === 'all' ||
    effectAllowed === 'uninitialized' ||
    effectAllowed.toLowerCase().includes(dropEffect)
  );
}
