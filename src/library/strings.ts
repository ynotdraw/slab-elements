import {
  isServer,
  type ReactiveController,
  type ReactiveControllerHost,
} from 'lit';

// The words Slab's elements say on their own, such as a dismiss button's or a
// page button's name. Each one an element shows can also be set on the
// element, through an attribute or a property, which wins over these.
//
// The English ones are kept in a table for each element rather than one for
// all of them, so an element bundles only its own: an app that imports one
// element doesn't ship every other element's words.
//
// English is built in. Other languages are registered with `registerStrings()`
// from "slab-elements/strings.js", and an element picks the table for the
// nearest `lang`, the way Calendar picks its `Intl` locale: "fr-CA" first,
// then "fr", then English. A registered table can leave strings out, and those
// are the next table's.
export interface Strings {
  activeItem: (
    text: string,
    state: { checked?: boolean; expanded?: boolean; selected?: boolean },
  ) => string;
  alertDialogCancel: string;
  alertDismiss: string;
  autocompleteResults: (count: number) => string;
  breadcrumb: string;
  calendarNextMonth: string;
  calendarPreviousMonth: string;
  calendarRangeSelected: (range: string) => string;
  calendarRangeStarted: (date: string) => string;
  calendarSelected: (date: string) => string;
  carouselMarker: (index: number) => string;
  carouselNext: string;
  carouselPrevious: string;
  carouselSlide: (index: number, total: number) => string;
  carouselSlideRole: string;
  carouselStart: string;
  carouselStop: string;
  colorAreaBrightness: string;
  colorAreaSaturation: string;
  colorPickerAlpha: string;
  colorPickerArea: string;
  colorPickerBrightness: string;
  colorPickerHex: string;
  colorPickerHue: string;
  colorPickerSaturation: string;
  colorPickerSwatches: string;
  comboboxRemove: (text: string) => string;
  comboboxRemoved: (text: string) => string;
  comboboxResults: (count: number) => string;
  commandPaletteResults: (count: number) => string;
  copyButtonCopied: string;
  copyButtonFailed: string;
  datePickerButton: string;
  dateRangeFieldEnd: string;
  dateRangeFieldStart: string;
  dateRangePickerButton: string;
  dateTimeFieldTimeZone: string;
  dateTimePickerButton: string;
  dateTimePickerTime: string;
  draggableCanceled: (label: string) => string;
  draggableDropped: (label: string, target: string) => string;
  draggableGrabbed: (label: string) => string;
  draggableHandle: (label: string) => string;
  draggableInstructions: string;
  draggableNoDropZones: (label: string) => string;
  draggableOver: (
    label: string,
    target: string,
    position: number,
    total: number,
  ) => string;
  fileDropAdded: (count: number) => string;
  fileDropNotAccepted: (count: number) => string;
  fileDropTooMany: string;
  floatingPanelInstructions: string;
  floatingPanelMove: string;
  floatingPanelResize: string;
  imageCompareDivider: string;
  imageCropArea: string;
  imageCropBottom: string;
  imageCropLeft: string;
  imageCropPosition: (
    x: number,
    y: number,
    width: number,
    height: number,
  ) => string;
  imageCropRight: string;
  imageCropTop: string;
  keyboardShortcutKey: (
    key: string,
    platform: 'apple' | 'other' | 'windows',
  ) => string;
  lightboxClose: string;
  lightboxNext: string;
  lightboxPrevious: string;
  lightboxSlide: (index: number, total: number) => string;
  lightboxZoomIn: string;
  lightboxZoomOut: string;
  marqueeStart: string;
  marqueeStop: string;
  mediaControls: string;
  mediaControlsCaptions: string;
  mediaControlsExitFullscreen: string;
  mediaControlsFullscreen: string;
  mediaControlsMute: string;
  mediaControlsPause: string;
  mediaControlsPlay: string;
  mediaControlsSeek: string;
  mediaControlsTime: (time: string, duration: string) => string;
  mediaControlsUnmute: string;
  mediaControlsVolume: string;
  messageLogLatest: string;
  monthFieldBadInput: string;
  monthFieldMonth: string;
  monthFieldRangeOverflow: (max: string) => string;
  monthFieldRangeUnderflow: (min: string) => string;
  monthFieldStepMismatch: (lower: string, upper?: string) => string;
  monthFieldYear: string;
  numberBadInput: string;
  pagination: string;
  paginationNext: string;
  paginationPage: (page: number) => string;
  paginationPrevious: string;
  passwordFieldShow: string;
  pinInputCharacter: (position: number, length: number) => string;
  qrCode: (value: string) => string;
  rangeSliderMaximum: string;
  rangeSliderMinimum: string;
  reorderInstructions: string;
  reorderMoved: (label: string, position: number, total: number) => string;
  searchFieldClear: string;
  signaturePadClear: string;
  signaturePadEmpty: string;
  signaturePadSigned: string;
  sortableListCanceled: (
    label: string,
    position: number,
    total: number,
  ) => string;
  sortableListDropped: (
    label: string,
    position: number,
    total: number,
  ) => string;
  sortableListGrabbed: (
    label: string,
    position: number,
    total: number,
  ) => string;
  sortableListGroupInstructions: string;
  sortableListHandle: (label: string) => string;
  sortableListInstructions: string;
  sortableListMoved: (label: string, position: number, total: number) => string;
  sortableListMovedToList: (
    label: string,
    list: string,
    position: number,
    total: number,
  ) => string;
  stepsComplete: string;
  tableColumnWidth: (width: number) => string;
  tableOfContents: string;
  tableReorder: string;
  tableReorderInstructions: string;
  tableReorderRow: (row: string) => string;
  tableResizeColumn: (column: string) => string;
  tableSelectAll: string;
  tableSelectRow: (row: string) => string;
  tableSelection: string;
  tableSorted: (column: string, sort: 'ascending' | 'descending') => string;
  tableToggleRow: string;
  tagsInputAdded: (text: string) => string;
  tagsInputRemove: (text: string) => string;
  tagsInputRemoved: (text: string) => string;
  tokenFieldAdded: (text: string) => string;
  tokenFieldRemoved: (text: string) => string;
  tourBack: string;
  tourClose: string;
  tourDone: string;
  tourNext: string;
  tourProgress: (index: number, total: number) => string;
  transferListAdd: string;
  transferListAddAll: string;
  transferListMoved: (texts: string[], list: string) => string;
  transferListRemove: string;
  transferListRemoveAll: string;
  treeInstructions: string;
  treeMoved: (
    label: string,
    parent: string | null,
    position: number,
    total: number,
  ) => string;
  weekFieldBadInput: string;
  weekFieldOption: (week: number, range?: string) => string;
  weekFieldRangeOverflow: (max: string) => string;
  weekFieldRangeUnderflow: (min: string) => string;
  weekFieldStepMismatch: (lower: string, upper?: string) => string;
  weekFieldValue: (week: number, year: number) => string;
  weekFieldWeek: string;
  weekFieldYear: string;
  wizardBack: string;
  wizardNext: string;
  wizardSubmit: string;
}

export const activeItemStrings = {
  activeItem: (text, { checked, expanded, selected }) =>
    [
      text,
      selected && 'selected',
      checked && 'checked',
      expanded === true && 'expanded',
      expanded === false && 'collapsed',
    ]
      .filter(Boolean)
      .join(', '),
} satisfies Partial<Strings>;

export const alertStrings = {
  alertDismiss: 'Dismiss',
} satisfies Partial<Strings>;

export const alertDialogStrings = {
  alertDialogCancel: 'Cancel',
} satisfies Partial<Strings>;

export const autocompleteStrings = {
  autocompleteResults: (count) =>
    count === 0 ? 'No results' : count === 1 ? '1 result' : `${count} results`,
} satisfies Partial<Strings>;

export const breadcrumbStrings = {
  breadcrumb: 'Breadcrumb',
} satisfies Partial<Strings>;

export const calendarStrings = {
  calendarNextMonth: 'Next month',
  calendarPreviousMonth: 'Previous month',
  calendarRangeSelected: (range) => `${range} selected`,
  calendarRangeStarted: (date) => `${date} starts the range. Pick its end.`,
  calendarSelected: (date) => `${date} selected`,
} satisfies Partial<Strings>;

export const carouselStrings = {
  carouselMarker: (index) => `Slide ${index + 1}`,
  carouselNext: 'Next slide',
  carouselPrevious: 'Previous slide',
  carouselSlide: (index, total) => `${index + 1} of ${total}`,
  carouselSlideRole: 'slide',
  carouselStart: 'Start slide rotation',
  carouselStop: 'Stop slide rotation',
} satisfies Partial<Strings>;

export const colorAreaStrings = {
  colorAreaBrightness: 'Brightness',
  colorAreaSaturation: 'Saturation',
} satisfies Partial<Strings>;

export const colorPickerStrings = {
  colorPickerAlpha: 'Alpha',
  colorPickerArea: 'Saturation and brightness',
  colorPickerBrightness: 'Brightness',
  colorPickerHex: 'Hex',
  colorPickerHue: 'Hue',
  colorPickerSaturation: 'Saturation',
  colorPickerSwatches: 'Swatches',
} satisfies Partial<Strings>;

export const comboboxStrings = {
  comboboxRemove: (text) => `Remove ${text}`,
  comboboxRemoved: (text) => `${text} removed`,
  comboboxResults: (count) =>
    count === 0 ? 'No results' : count === 1 ? '1 result' : `${count} results`,
} satisfies Partial<Strings>;

export const commandPaletteStrings = {
  commandPaletteResults: (count) =>
    count === 0 ? 'No results' : count === 1 ? '1 result' : `${count} results`,
} satisfies Partial<Strings>;

export const copyButtonStrings = {
  copyButtonCopied: 'Copied',
  copyButtonFailed: "Couldn't copy",
} satisfies Partial<Strings>;

export const datePickerStrings = {
  datePickerButton: 'Choose date',
} satisfies Partial<Strings>;

export const dateRangeFieldStrings = {
  dateRangeFieldEnd: 'End',
  dateRangeFieldStart: 'Start',
} satisfies Partial<Strings>;

export const dateRangePickerStrings = {
  dateRangePickerButton: 'Choose dates',
} satisfies Partial<Strings>;

export const dateTimeFieldStrings = {
  dateTimeFieldTimeZone: 'Time zone',
} satisfies Partial<Strings>;

export const dateTimePickerStrings = {
  dateTimePickerButton: 'Choose date and time',
  dateTimePickerTime: 'Time',
} satisfies Partial<Strings>;

export const draggableStrings = {
  draggableCanceled: (label) => `Drag canceled. ${label} wasn't dropped`,
  draggableDropped: (label, target) => `${label} dropped on ${target}`,
  draggableGrabbed: (label) => `${label} picked up`,
  draggableHandle: (label) => `Drag ${label}`,
  draggableInstructions:
    'Press Space to pick it up. Then use the arrow keys to choose where it goes, Space to drop it, and Escape to cancel.',
  draggableNoDropZones: (label) => `Nowhere to drop ${label}`,
  draggableOver: (label, target, position, total) =>
    `${label} over ${target}, ${position} of ${total}`,
} satisfies Partial<Strings>;

export const fileDropStrings = {
  fileDropAdded: (count) =>
    count === 1 ? '1 file added' : `${count} files added`,
  fileDropNotAccepted: (count) =>
    count === 1
      ? "1 file isn't an accepted type"
      : `${count} files aren't an accepted type`,
  fileDropTooMany: 'Only one file can be added',
} satisfies Partial<Strings>;

export const floatingPanelStrings = {
  floatingPanelInstructions:
    'Press the arrow keys to move or resize it, and hold Shift to go further.',
  floatingPanelMove: 'Move',
  floatingPanelResize: 'Resize',
} satisfies Partial<Strings>;

export const imageCompareStrings = {
  imageCompareDivider: 'Divider',
} satisfies Partial<Strings>;

export const imageCropStrings = {
  imageCropArea: 'Crop area',
  imageCropBottom: 'Bottom edge',
  imageCropLeft: 'Left edge',
  imageCropPosition: (x, y, width, height) =>
    `${width} by ${height} pixels, at ${x}, ${y}`,
  imageCropRight: 'Right edge',
  imageCropTop: 'Top edge',
} satisfies Partial<Strings>;

// How Apple writes each key in its menus, such as "⌘" for Command.
const appleKeys: Record<string, string> = {
  ' ': 'Space',
  Alt: '⌥',
  ArrowDown: '↓',
  ArrowLeft: '←',
  ArrowRight: '→',
  ArrowUp: '↑',
  Backspace: '⌫',
  Control: '⌃',
  Delete: '⌦',
  Enter: '↩',
  Escape: 'Esc',
  Meta: '⌘',
  Shift: '⇧',
  Tab: '⇥',
};

// How Windows and Linux write them, such as "Ctrl" for Control.
const otherKeys: Record<string, string> = {
  ' ': 'Space',
  ArrowDown: '↓',
  ArrowLeft: '←',
  ArrowRight: '→',
  ArrowUp: '↑',
  Control: 'Ctrl',
  Escape: 'Esc',
};

export const keyboardShortcutStrings = {
  keyboardShortcutKey: (key, platform) => {
    if (key === 'Meta' && platform === 'windows') {
      return 'Win';
    }

    const name = (platform === 'apple' ? appleKeys : otherKeys)[key];

    return name ?? (key.length === 1 ? key.toUpperCase() : key);
  },
} satisfies Partial<Strings>;

export const lightboxStrings = {
  lightboxClose: 'Close',
  lightboxNext: 'Next image',
  lightboxPrevious: 'Previous image',
  lightboxSlide: (index, total) => `${index + 1} of ${total}`,
  lightboxZoomIn: 'Zoom in',
  lightboxZoomOut: 'Zoom out',
} satisfies Partial<Strings>;

export const marqueeStrings = {
  marqueeStart: 'Start scrolling',
  marqueeStop: 'Stop scrolling',
} satisfies Partial<Strings>;

export const mediaControlsStrings = {
  mediaControls: 'Media controls',
  mediaControlsCaptions: 'Captions',
  mediaControlsExitFullscreen: 'Exit full screen',
  mediaControlsFullscreen: 'Full screen',
  mediaControlsMute: 'Mute',
  mediaControlsPause: 'Pause',
  mediaControlsPlay: 'Play',
  mediaControlsSeek: 'Seek',
  mediaControlsTime: (time, duration) => `${time} of ${duration}`,
  mediaControlsUnmute: 'Unmute',
  mediaControlsVolume: 'Volume',
} satisfies Partial<Strings>;

export const messageLogStrings = {
  messageLogLatest: 'Jump to latest',
} satisfies Partial<Strings>;

export const monthFieldStrings = {
  monthFieldBadInput: 'Enter a month and a year.',
  monthFieldMonth: 'Month',
  monthFieldRangeOverflow: (max) => `Choose ${max} or earlier.`,
  monthFieldRangeUnderflow: (min) => `Choose ${min} or later.`,
  monthFieldStepMismatch: (lower, upper) =>
    upper === undefined ? `Choose ${lower}.` : `Choose ${lower} or ${upper}.`,
  monthFieldYear: 'Year',
} satisfies Partial<Strings>;

export const numberStrings = {
  numberBadInput: 'Enter a number.',
} satisfies Partial<Strings>;

export const paginationStrings = {
  pagination: 'Pagination',
  paginationNext: 'Next',
  paginationPage: (page) => `Page ${page}`,
  paginationPrevious: 'Previous',
} satisfies Partial<Strings>;

export const passwordFieldStrings = {
  passwordFieldShow: 'Show password',
} satisfies Partial<Strings>;

export const pinInputStrings = {
  pinInputCharacter: (position, length) => `Character ${position} of ${length}`,
} satisfies Partial<Strings>;

export const qrCodeStrings = {
  qrCode: (value) => `QR code: ${value}`,
} satisfies Partial<Strings>;

export const rangeSliderStrings = {
  rangeSliderMaximum: 'Maximum',
  rangeSliderMinimum: 'Minimum',
} satisfies Partial<Strings>;

// Shared by the collections whose items move with Control or Command and
// Shift and the up and down arrow keys: Grid List, Listbox and Table.
export const reorderStrings = {
  reorderInstructions:
    'To move the active item, hold Control or Command and Shift, and press the up or down arrow key.',
  reorderMoved: (label, position, total) =>
    `${label} moved to position ${position} of ${total}`,
} satisfies Partial<Strings>;

export const searchFieldStrings = {
  searchFieldClear: 'Clear search',
} satisfies Partial<Strings>;

export const signaturePadStrings = {
  signaturePadClear: 'Clear signature',
  signaturePadEmpty: 'Empty',
  signaturePadSigned: 'Signed',
} satisfies Partial<Strings>;

export const sortableListStrings = {
  sortableListCanceled: (label, position, total) =>
    `Reorder canceled. ${label} is back at position ${position} of ${total}`,
  sortableListDropped: (label, position, total) =>
    `${label} dropped at position ${position} of ${total}`,
  sortableListGrabbed: (label, position, total) =>
    `${label} picked up at position ${position} of ${total}`,
  sortableListGroupInstructions:
    'Press Space to pick it up. Then use the up and down arrow keys to move it, the left and right arrow keys to move it to another list, Space to drop it, and Escape to cancel.',
  sortableListInstructions:
    'Press Space to pick it up. Then use the arrow keys to move it, Space to drop it, and Escape to cancel.',
  sortableListMoved: (label, position, total) =>
    `${label} moved to position ${position} of ${total}`,
  sortableListMovedToList: (label, list, position, total) =>
    `${label} moved to ${list}, position ${position} of ${total}`,
} satisfies Partial<Strings>;

export const sortableListItemStrings = {
  sortableListHandle: (label) => `Reorder ${label}`,
} satisfies Partial<Strings>;

export const stepsStrings = {
  stepsComplete: 'Completed',
} satisfies Partial<Strings>;

export const tableStrings = {
  tableReorder: 'Reorder',
  tableReorderInstructions:
    'To move the row, hold Control or Command and Shift, and press the up or down arrow key.',
  tableReorderRow: (row) => `Reorder ${row}`,
  tableSelectAll: 'Select all',
  tableSelectRow: (row) => `Select ${row}`,
  tableSelection: 'Selection',
  tableToggleRow: 'Expand',
} satisfies Partial<Strings>;

export const tableColumnHeaderStrings = {
  tableColumnWidth: (width) => `${width} pixels`,
  tableResizeColumn: (column) => `Resize ${column}`,
  tableSorted: (column, sort) => `Sorted by ${column}, ${sort}`,
} satisfies Partial<Strings>;

export const tableOfContentsStrings = {
  tableOfContents: 'On this page',
} satisfies Partial<Strings>;

export const tagsInputStrings = {
  tagsInputAdded: (text) => `${text} added`,
  tagsInputRemove: (text) => `Remove ${text}`,
  tagsInputRemoved: (text) => `${text} removed`,
} satisfies Partial<Strings>;

export const tokenFieldStrings = {
  tokenFieldAdded: (text) => `${text} added`,
  tokenFieldRemoved: (text) => `${text} removed`,
} satisfies Partial<Strings>;

export const tourStrings = {
  tourBack: 'Back',
  tourClose: 'Close tour',
  tourDone: 'Done',
  tourNext: 'Next',
  tourProgress: (index, total) => `${index + 1} of ${total}`,
} satisfies Partial<Strings>;

export const transferListStrings = {
  transferListAdd: 'Add',
  transferListAddAll: 'Add all',
  transferListMoved: (texts, list) =>
    texts.length === 1
      ? `${texts[0]} moved to ${list}`
      : `${texts.length} items moved to ${list}`,
  transferListRemove: 'Remove',
  transferListRemoveAll: 'Remove all',
} satisfies Partial<Strings>;

export const treeStrings = {
  treeInstructions:
    'To move the active item, hold Control or Command and Shift, and press the up or down arrow key to move it among the items beside it, or the left or right arrow key to move it out of its parent or into the item above it.',
  treeMoved: (label, parent, position, total) =>
    parent === null
      ? `${label} moved to position ${position} of ${total}`
      : `${label} moved to position ${position} of ${total} in ${parent}`,
} satisfies Partial<Strings>;

export const weekFieldStrings = {
  weekFieldBadInput: 'Enter a year and a week.',
  weekFieldOption: (week, range) =>
    range === undefined ? `Week ${week}` : `Week ${week}, ${range}`,
  weekFieldRangeOverflow: (max) => `Choose ${max} or earlier.`,
  weekFieldRangeUnderflow: (min) => `Choose ${min} or later.`,
  weekFieldStepMismatch: (lower, upper) =>
    upper === undefined ? `Choose ${lower}.` : `Choose ${lower} or ${upper}.`,
  weekFieldValue: (week, year) => `week ${week} of ${year}`,
  weekFieldWeek: 'Week',
  weekFieldYear: 'Year',
} satisfies Partial<Strings>;

export const wizardStrings = {
  wizardBack: 'Back',
  wizardNext: 'Next',
  wizardSubmit: 'Submit',
} satisfies Partial<Strings>;

// Kept under a registered symbol rather than in this module, so more than one
// copy of Slab on a page shares the tables registered with any of them.
const key = Symbol.for('slab.strings');

type Tables = Map<string, Partial<Strings>>;

function tables(): Tables {
  const holder = globalThis as { [key]?: Tables };

  holder[key] ??= new Map();

  return holder[key];
}

/**
 * Adds strings for a language, such as "fr" or "fr-CA", to any already
 * registered for it. Elements whose nearest `lang` is that language use them,
 * and English for any left out.
 */
export function registerStrings(lang: string, strings: Partial<Strings>) {
  const name = lang.toLowerCase();

  tables().set(name, { ...tables().get(name), ...strings });

  // So elements already on the page take it up. A server has none.
  if (!isServer) {
    globalThis.dispatchEvent(new Event('slab-strings-change'));
  }
}

// The nearest `lang`, through shadow roots, since an element in one can't see
// the page's with `closest()` alone.
export function langOf(element: Element) {
  // A server knows an element's own attributes, but not what it's in.
  /* v8 ignore next 3 */
  if (isServer) {
    return element.getAttribute('lang')?.toLowerCase() ?? '';
  }

  let node: Element | undefined = element;

  while (node) {
    const lang = node.closest('[lang]:not([lang=""])')?.getAttribute('lang');

    if (lang) {
      return lang.toLowerCase();
    }

    const root = node.getRootNode();
    node = root instanceof ShadowRoot ? root.host : undefined;
  }

  return '';
}

/**
 * The strings for an element, from the table for its nearest `lang`, and from
 * `english`, its own English ones, for any that table leaves out.
 */
export function stringsFor<T extends Partial<Strings>>(
  element: Element,
  english: T,
): T {
  const lang = langOf(element);
  const [language] = lang.split('-', 1);

  return {
    ...english,
    ...tables().get(String(language)),
    ...tables().get(lang),
  };
}

/**
 * Gives its host the strings for its nearest `lang`, and renders it again when
 * a table is registered. `english` is the host's own English strings, such as
 * `alertStrings`.
 */
export default class StringsController<
  T extends Partial<Strings>,
> implements ReactiveController {
  get value(): T {
    return stringsFor(this.#host, this.#english);
  }

  hostConnected() {
    globalThis.addEventListener('slab-strings-change', this.#onChange);
  }

  hostDisconnected() {
    globalThis.removeEventListener('slab-strings-change', this.#onChange);
  }

  constructor(host: ReactiveControllerHost & Element, english: T) {
    this.#host = host;
    this.#english = english;
    host.addController(this);
  }

  #english: T;

  #host: ReactiveControllerHost & Element;

  #onChange = () => {
    this.#host.requestUpdate();
  };
}
