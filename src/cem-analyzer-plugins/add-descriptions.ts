import { type Package } from 'custom-elements-manifest' with { type: 'json' };

type Descriptions = Record<string, string>;

type Kind = 'cssParts' | 'cssStates' | 'events' | 'members' | 'slots';

// What many elements share, such as `label`, `disabled` and "change", is
// described once here rather than in every element. Members are keyed by
// property name, and an attribute takes its property's description.
const shared: Record<Kind, Descriptions> = {
  cssParts: {
    loading: "Around the `loading` slot, at the end while it's `busy`",
    'validity-message':
      'The validity message, which says why the value is invalid',
    input: 'The input',
  },
  cssStates: {
    busy: "While it's `busy`, loading more.",
    active:
      "While it's the active one, which the keyboard moves through while focus stays on its container.",
    checked: "While it's checked.",
    disabled: "While it's disabled.",
    dragging: 'While the user drags its thumb.',
    empty: 'While it has no value.',
    error:
      "While it's invalid and its validity message shows, which is once its validity is reported, as when its form is submitted.",
    open: "While it's open.",
    pressed: "While it's pressed.",
    readonly: "While it's read-only.",
    required: "While it's required, for styles such as an asterisk.",
    selected: "While it's selected.",
  },
  events: {
    beforetoggle:
      "Before it opens or closes, as a `ToggleEvent` that doesn't bubble. Cancel it while it's opening to keep it closed.",
    change:
      "When the user changes its value, as a native control's does. Setting it from code doesn't dispatch it.",
    input:
      "As the user changes its value, as a native control's does. Setting it from code doesn't dispatch it.",
    loadmore:
      "When the end of it nears the user's view, while it isn't `busy`, for loading more. Set `busy` while you load, and add nothing when there's nothing more.",
    invalid:
      "When a check finds its value invalid, as a native control's does. Cancel it to leave the validity message unshown, after a blur, a submit or `reportValidity()`, and focus where it is.",
    toggle:
      "When it opens or closes, as a `ToggleEvent` with `oldState` and `newState` that doesn't bubble, as a popover's does.",
  },
  members: {
    busy: "More is loading. A screenreader waits until it's unset, as `aria-busy` says, and the `loading` slot shows at the end. \"loadmore\" isn't dispatched while it's set.",
    autocomplete:
      "What the browser may fill it with, as a native input's `autocomplete` says.",
    checkValidity:
      'Whether its value is valid. Dispatches "invalid" when it isn\'t, as a native control\'s does.',
    click: "Clicks it, as a native element's `click()` does.",
    closeDelay:
      'How many milliseconds it waits after the pointer and focus leave before it closes.',
    customValidity:
      'Makes it invalid with this message, as `setCustomValidity()` does, and shows the message at once rather than once validity is reported, for an error the page already knows about, such as one from a server. Removing it, or setting it to an empty string, makes it valid again, unless something else makes it invalid.',
    defaultChecked:
      "Whether it starts checked, and is checked again when its form resets. It's the `checked` attribute, as a native input's `defaultChecked` is, so setting it sets the attribute, and `checked` with it.",
    defaultEndValue:
      "The end value it starts with, and goes back to when its form resets. It's the `end-value` attribute, as a native input's `defaultValue` is its `value` attribute, so setting it sets the attribute, and `endValue` with it.",
    defaultSelected:
      "Whether it starts selected, and is selected again when its form resets. It's the `selected` attribute, as a native option's `defaultSelected` is, so setting it sets the attribute, and `selected` with it.",
    defaultStartValue:
      "The start value it starts with, and goes back to when its form resets. It's the `start-value` attribute, as a native input's `defaultValue` is its `value` attribute, so setting it sets the attribute, and `startValue` with it.",
    defaultValue:
      "The value it starts with, and goes back to when its form resets. It's the `value` attribute, as a native input's `defaultValue` is, so setting it sets the attribute, and `value` with it.",
    disabled:
      "Disables it, as `disabled` does a native control: the user can't focus or use it, and a form control's value isn't submitted.",
    focus: 'Focuses it, or the part of it that takes focus.',
    form: 'The form it belongs to, or `null`.',
    formDisabledCallback:
      'Called by the browser when an ancestor `<fieldset>` is disabled or enabled. Not for calling yourself.',
    formResetCallback:
      'Called by the browser when its form resets. Not for calling yourself.',
    formStateRestoreCallback:
      'Called by the browser when it restores the value, such as after the back button. Not for calling yourself.',
    hide: 'Closes it.',
    hideLabel:
      'Hides the label visually and leaves it as the accessible name, for a design that shows the label some other way.',
    label:
      "Names it. It's the accessible name, and the visible label where there is one.",
    labels:
      "The `<label>` elements associated with it, as a native control's `labels`: each `<label for>` that names its `id`, and a `<label>` around it.",
    maxlength:
      "The most characters the user can type, as a native input's `maxlength`.",
    minlength:
      "The fewest characters a valid value has, as a native input's `minlength`.",
    multiple: 'Lets more than one be selected at a time.',
    name: "The name its value is submitted under, as a native control's `name`.",
    open: "Whether it's open. Set it to open or close it.",
    openDelay:
      'How many milliseconds the pointer rests on the anchor before it opens.',
    pattern:
      "A regular expression a valid value matches, as a native input's `pattern`.",
    placeholder:
      "Shown while it's empty, as a native input's `placeholder`. It's a hint, not a label.",
    readonly:
      'Lets the user select the value but not change it, as `readonly` does a native input. The value is still submitted.',
    reportValidity:
      'Whether its value is valid. When it isn\'t, dispatches "invalid" and shows the validity message, as a native control\'s does.',
    required:
      'Makes it invalid while it has no value, as `required` does a native control.',
    select: "Selects its text, as a native input's `select()` does.",
    setCustomValidity:
      "Makes it invalid with a message of your own, or valid again with an empty one, as a native control's does.",
    setSelectionRange:
      "Selects part of its text, as a native input's `setSelectionRange()` does.",
    setValidity:
      'Sets its validity and message, as `ElementInternals.setValidity()` does, for checks of your own beyond `setCustomValidity()`.',
    show: 'Opens it.',
    toggle:
      "Opens it when it's closed, and closes it when it's open, as a native popover's `togglePopover()` does. `true` only opens it and `false` only closes it. Returns whether it's open.",
    validity: "Its `ValidityState`, as a native control's.",
    willValidate:
      "Whether its validity is checked when its form submits. It isn't while it's disabled or read-only.",
  },
  slots: {
    loading:
      "Shown at the end while it's `busy`, such as a spinner or “Loading…”. It's hidden from the accessibility tree, where `aria-busy` says it's loading.",
    description:
      "Text that describes it, such as a hint or what the validity message means. It's its accessible description.",
    'validity-message':
      "Shown in place of the validity message's text while it's invalid and the message shows, for wording of your own, a translation, or a link. It's part of its accessible description, and `validationMessage` stays the browser's or `setCustomValidity()`'s.",
  },
};

// What's particular to one element, or means something else on it than the
// shared description says, keyed by tag name.
const own: Record<string, Partial<Record<Kind, Descriptions>>> = {
  'slab-alert': {
    cssParts: {
      alert: 'The alert, around its text',
      'dismiss-button': 'The button that dismisses it',
    },
    events: {
      dismiss:
        'When its dismiss button is pressed. Cancel it to keep the alert.',
    },
  },
  'slab-autocomplete': {
    cssParts: { input: 'The input that filters the Options' },
    cssStates: {
      empty:
        'While no Option matches what the user typed and none are loading, for a "no results" message of your own.',
    },
    events: {
      search:
        'When `query` changes, as the user types or Escape empties the input, for loading the Options that match it, such as from a server.',
    },
  },
  'slab-breadcrumb': {
    cssParts: {
      item: "Each link's list item",
      separator: 'What sits between two links, before every one but the first',
    },
    members: { items: 'The slotted links, in order.' },
  },
  'slab-calendar': {
    events: {
      change:
        "When the user selects a day, or both ends of a range. Setting `value` doesn't dispatch it.",
    },
  },
  'slab-carousel': {
    cssStates: {
      first: 'While its first slide shows.',
      last: 'While its last slide shows.',
      rotating: "While it's rotating through its slides on its own.",
    },
    events: {
      change:
        "When the user moves to another slide. Setting `index` doesn't dispatch it.",
    },
    members: { slides: 'Its slides, in order.' },
  },
  'slab-checkbox': {
    cssStates: {
      indeterminate: "While it's indeterminate, neither checked nor unchecked.",
    },
    members: {
      indeterminate:
        "Shows it as neither checked nor unchecked, as a native checkbox's `indeterminate` does. Checking or unchecking it clears it.",
    },
  },
  'slab-color-picker': {
    cssParts: { hex: 'The text input for the color as a hex code' },
    cssStates: {
      dragging: 'While the user drags a thumb.',
    },
  },
  'slab-combobox': {
    cssStates: {
      empty:
        'While no option matches what the user typed, for a "no results" message of your own.',
    },
    events: {
      search:
        "As the user types, when `query` changes, for loading the Options that match it, such as from a server. Setting `value` from code doesn't dispatch it.",
    },
    members: {
      defaultValue:
        "The value it selects when none of its Options has `selected`, and goes back to when its form resets. It's the `value` attribute, so setting it sets the attribute, and `value` with it.",
      options: 'Its Options, in order.',
      selectedOption: 'The first selected Option, or `null`.',
    },
  },
  'slab-command-palette': {
    events: {
      run: "From an Option when it's chosen: clicked, picked with Enter, or its Keyboard Shortcut pressed, even while the palette is closed. Read the command from `event.target.value`.",
    },
    cssStates: {
      empty:
        'While no command matches what the user typed, for a "no results" message of your own.',
    },
    members: { options: 'Its Options, in order.' },
  },
  'slab-context-menu': {
    members: {
      items: 'Its Menu Items, in order.',
      toggle:
        "Opens it when it's closed, below whatever in the target has focus, and closes it when it's open, as a native popover's `togglePopover()` does. `true` only opens it, without moving it when it's open, and `false` only closes it. Returns whether it's open.",
    },
  },
  'slab-copy-button': {
    cssParts: { button: 'The button' },
    cssStates: {
      copied: 'For `feedback-duration` after the text is copied.',
      failed: 'For `feedback-duration` after the clipboard refuses.',
    },
    events: {
      copied: 'When the text is copied.',
      'copy-error':
        "When the text can't be copied, such as when the browser doesn't allow it.",
    },
  },
  'slab-date-picker': {
    cssParts: { calendar: 'The Calendar in the popover' },
  },
  'slab-date-range-field': {
    cssParts: {
      end: 'The fields for the end date',
      start: 'The fields for the start date',
    },
  },
  'slab-date-range-picker': {
    cssParts: {
      calendar: 'The Calendar in the popover',
      end: 'The fields for the end date',
      start: 'The fields for the start date',
    },
  },
  'slab-date-time-field': {
    events: {
      change:
        "When the user changes its value or its time zone, as a native control's does. Setting either from code doesn't dispatch it.",
      input:
        "As the user changes its value or its time zone, as a native control's does. Setting either from code doesn't dispatch it.",
    },
  },
  'slab-date-time-picker': {
    cssParts: {
      calendar: 'The Calendar in the popover',
      time: 'The time input',
    },
    events: {
      change:
        "When the user changes its value or its time zone, as a native control's does. Setting either from code doesn't dispatch it.",
      input:
        "As the user changes its value or its time zone, as a native control's does. Setting either from code doesn't dispatch it.",
    },
  },
  'slab-dialog': {
    events: {
      cancel:
        'When something asks it to close: Escape, a click outside with `closedby="any"`, or `requestClose()`. Cancel it to keep it open, as a native dialog\'s.',
      close: "When it closes, as a native dialog's does.",
    },
    members: {
      close:
        "Closes it, setting `returnValue` to the value given, as a native dialog's `close()` does.",
      modal:
        'Makes setting `open` open it as a modal, as `showModal()` does. A native `<dialog>` has no such attribute: its `open` is always non-modal.',
      open: "Whether it's open. Setting it opens it non-modally, as `open` does on a `<dialog>`, unless `modal` is set.",
      requestClose:
        'Asks it to close, as a native dialog\'s `requestClose()` does: "cancel" first, then a close that sets `returnValue` to the value given, unless "cancel" is canceled.',
      show: "Opens it non-modally, as a native dialog's `show()` does, whether or not `modal` is set. The rest of the page stays interactive.",
      showModal:
        "Opens it as a modal, as a native dialog's `showModal()` does, whether or not `modal` is set.",
    },
    slots: { label: 'Its heading, in place of `label`' },
  },
  'slab-disclosure': {
    members: {
      name: "Groups it with every other Disclosure of the same name, so opening one closes the rest, as a native `<details>`'s `name` does.",
    },
  },
  'slab-drawer': {
    cssStates: {
      swiping: "While it's swiped, until it's let go of.",
    },
    events: {
      snappointchange:
        "When it moves to another snap point as it's swiped, or as focus moves past the viewport's edge. Setting `snapPoint` doesn't dispatch it.",
    },
    members: {
      show: "Opens it non-modally, as a native dialog's `show()` does.",
      showModal:
        "Opens it as a modal, as a native dialog's `showModal()` does, with a backdrop and the rest of the page inert.",
    },
  },
  'slab-draggable': {
    cssStates: {
      grabbed: "While it's picked up or dragged.",
    },
    events: {
      dragend:
        'When the drag ends, as a `DragEvent`, dropped or not. Its `dataTransfer.dropEffect` is the Drop Zone\'s `drop-effect` when it was dropped, and "none" when it wasn\'t.',
      dragstart:
        "When a drag starts, as a `DragEvent`. Set what's dragged with its `dataTransfer.setData()`, or cancel it to stop the drag.",
    },
  },
  'slab-drop-zone': {
    cssStates: {
      droppable: 'While a Draggable it would take is dragged.',
      over: 'While a drag it would take is over it.',
    },
    events: {
      dragenter: 'When a drag it would take comes over it, as a `DragEvent`.',
      dragleave:
        'When a drag it would take leaves it, or ends over it without a drop, as a `DragEvent`.',
      dragover: 'While a drag it would take is over it, as a `DragEvent`.',
      drop: "When what's dragged is dropped on it, as a `DragEvent`. Read what it is from its `dataTransfer`.",
    },
  },
  'slab-editable': {
    cssStates: {
      editing: "While it's being edited.",
    },
    events: {
      input:
        'When an edit that changes its value is committed, just before "change", as a native `<select>` dispatches it. Not as it\'s typed, since `value` only changes on commit.',
    },
  },
  'slab-feed': {
    members: { items: 'Its Feed Items, in order.' },
  },
  'slab-field': {
    cssStates: {
      disabled: 'While `disabled` is set.',
      error: 'While `error` is set.',
      required: 'While `required` is set, for styles such as an asterisk.',
    },
    members: {
      disabled:
        'Matches `:state(disabled)`, for styles. Disable the control itself too.',
      error:
        "Sets the control's `aria-invalid`, so a screenreader says it's invalid and reads the description saying why. Also matches `:state(error)`.",
      required:
        'Matches `:state(required)`, for styles such as an asterisk. Make the control itself required too.',
    },
    slots: {
      control:
        "The control the label names, such as an `<input>`. It's given an `id` and is described by `description`.",
      description:
        'Text that describes the control, through its `aria-describedby`.',
    },
  },
  'slab-file-drop': {
    cssStates: {
      'drag-over': 'While the user drags files over it.',
    },
    members: {
      files: "The files chosen or dropped, as a native file input's `files`.",
    },
  },
  'slab-floating-panel': {
    cssStates: {
      moving: "While a pointer moves it, until it's let go of.",
      resizing: "While a pointer resizes it, until it's let go of.",
    },
    events: {
      positionchange:
        "When the user finishes moving it: when a pointer that moved it is let go of, and on each arrow key on the move handle. Setting `x` or `y` doesn't dispatch it.",
      sizechange:
        "When the user finishes resizing it: when a pointer that resized it is let go of, and on each arrow key on the resize handle. Setting `width` or `height` doesn't dispatch it.",
    },
  },
  'slab-form': {
    members: {
      action: "Where it submits to, as a native form's `action`.",
      autocomplete:
        "Whether the browser may fill its controls, as a native form's `autocomplete`.",
      elements: "Its controls, as a native form's `elements`.",
      enctype: "How it encodes what it submits, as a native form's `enctype`.",
      method: "How it submits, as a native form's `method`.",
      name: "Its name, as a native form's `name`.",
      novalidate:
        "Submits without checking validity, as a native form's `novalidate`.",
      requestSubmit:
        'Submits it as a submit button would, checking validity and dispatching "submit", as a native form\'s `requestSubmit()`.',
      reset: "Resets its controls, as a native form's `reset()`.",
      submit:
        'Submits it without checking validity or dispatching "submit", as a native form\'s `submit()`.',
      target: "Where the response opens, as a native form's `target`.",
    },
  },
  'slab-grid-list': {
    members: {
      items: 'Its Grid List Items, in order.',
      selectedItem: 'The first selected item, or `null`.',
      selectedItems: 'Every selected item, in order.',
    },
  },
  'slab-grid-list-item': {
    cssStates: {
      'drop-after':
        'While a row is dragged over it and would be dropped after it.',
      'drop-before':
        'While a row is dragged over it and would be dropped before it.',
      grabbed: "While it's dragged.",
      selectable: 'While its Grid List is selectable.',
    },
    events: {
      move: "When the user moves it, by dragging it or with the keyboard, in a `reorderable` Grid List. It's already where it was moved to.",
    },
  },
  'slab-hover-card': {
    cssParts: { card: 'The card' },
    slots: { anchor: 'What the card is about, such as a link' },
  },
  'slab-image-compare': {
    cssStates: { dragging: 'While the user drags its divider.' },
    events: {
      change:
        "When the user finishes moving the divider. Setting `value` doesn't dispatch it.",
    },
  },
  'slab-image-crop': {
    cssStates: {
      dragging: 'While the user drags the area or one of its handles.',
    },
    events: {
      change:
        "When the user has moved or resized the area: each step with the keyboard, and at the end of a drag. Setting `crop` doesn't dispatch it.",
      error:
        'When the image fails to load, as a native `<img>`\'s "error". Like the native event, it doesn\'t bubble.',
      input:
        "As the user moves or resizes the area. Setting `crop` doesn't dispatch it.",
      load: 'When the image has loaded and the area is on it, as a native `<img>`\'s "load". Like the native event, it doesn\'t bubble.',
    },
  },
  'slab-keyboard-shortcut': {
    events: {
      shortcut:
        'When its keys are pressed, before its control is clicked or focused. Cancel it to do something else.',
    },
  },
  'slab-lightbox': {
    cssStates: {
      dragging:
        "While a pointer pans or pinches the image, until it's let go of.",
      first: 'While its first image shows.',
      last: 'While its last image shows.',
      'max-zoom':
        "While it's zoomed in as far as `max-zoom` lets it, which is always when `max-zoom` is 1.",
      zoomed: "While it's zoomed in past 1.",
    },
    events: {
      change:
        "When the user moves to another image. Setting `index` doesn't dispatch it.",
      zoomchange:
        "When the user zooms in or out: on each button press, key press and wheel step, and when a pinch is let go of. Setting `zoom` doesn't dispatch it.",
    },
    members: { slides: 'Its images, in order.' },
  },
  'slab-listbox': {
    members: {
      defaultValue:
        "The value it selects when none of its Options has `selected`, and goes back to when its form resets. It's the `value` attribute, so setting it sets the attribute, and `value` with it.",
      options: 'Its Options, in order.',
    },
  },
  'slab-marquee': {
    cssStates: {
      running:
        'While it moves: not stopped, and not paused by the pointer or focus.',
      stopped:
        "While it's stopped, by its button or `stop()`, or because the user prefers reduced motion.",
    },
  },
  'slab-menu': {
    cssStates: {
      submenu: "While it's a submenu, opened from an item of another Menu.",
    },
    events: {
      loadmore:
        "When it opens with the end of it in the user's view, or the end nears it, while it isn't `busy`, for loading its Menu Items or more of them. Set `busy` while you load, and add nothing when there's nothing more. It doesn't bubble, so a Menu never hears its submenus'.",
    },
    members: { items: 'Its Menu Items, in order.' },
  },
  'slab-menu-item': {
    members: {
      type: '"checkbox" for an item that\'s checked and unchecked, "radio" for one that\'s checked within its Menu Group, or "item".',
    },
  },
  'slab-menubar': {
    members: { menus: 'Its Menus, in order.' },
  },
  'slab-media-controls': {
    // The sliders are void elements, which can't hold a comment.
    cssParts: {
      seek: 'The slider that seeks, from the start of the media to its end. It has `--media-controls-played` and `--media-controls-buffered`, how much has played and loaded as percentages.',
      volume:
        "The volume slider. It's at 0 while the media is muted. It has `--media-controls-volume`, the volume as a percentage. It's hidden where the browser doesn't let a page set the volume, as on iPhone and iPad.",
    },
    cssStates: {
      captions: "While its media's captions show.",
      ended: "While its media has ended, as a native `<video>`'s `ended` says.",
      fullscreen: "While it's full screen.",
      muted:
        'While its media is muted, as a native `<video>` matches `:muted`.',
      paused:
        'While its media is paused, as a native `<video>` matches `:paused`. It is without media, too.',
      playing:
        'While its media is playing, as a native `<video>` matches `:playing`.',
      waiting:
        'While its media is playing but waiting for data to go on, as a native `<video>` matches `:buffering`.',
    },
  },
  'slab-message-log': {
    cssStates: {
      'at-end':
        "While it's scrolled to the newest message, and stays there as messages are added.",
    },
  },
  'slab-meter': {
    cssParts: { meter: 'The meter' },
    cssStates: {
      'even-less-good':
        'While its value is in the region furthest from the optimum one.',
      optimum:
        'While its value is in the optimum region, as a native `<meter>` works it out.',
      suboptimum: 'While its value is in a region next to the optimum one.',
    },
    members: { value: 'The measurement, between `min` and `max`.' },
  },
  'slab-navigation-menu': {
    cssParts: { item: "Each item's list item" },
    members: { items: 'Its Navigation Menu Items, in order.' },
  },
  'slab-navigation-menu-item': {
    cssParts: { item: "Each link's list item" },
    members: { items: "What's in its panel, in order." },
  },
  'slab-navigation-tree': {
    members: { items: 'Its top-level Navigation Tree Items, in order.' },
  },
  'slab-navigation-tree-item': {
    cssStates: {
      current: "While it's `current`, the page the user is on.",
      'current-ancestor':
        "While the current item is one of its children, or in one of them, whether it's expanded or not.",
      expanded: "While it's expanded, showing its children.",
      parent: 'While it has children.',
    },
    events: {
      toggle:
        'When it expands or collapses, as a `ToggleEvent` with `oldState` and `newState`, as a native `<details>` does. It bubbles, so its Navigation Tree hears it.',
    },
    members: { items: 'Its children.' },
  },
  'slab-option': {
    cssStates: {
      'drop-after':
        'While an Option is dragged over it and would be dropped after it.',
      'drop-before':
        'While an Option is dragged over it and would be dropped before it.',
      grabbed: "While it's dragged.",
    },
    events: {
      move: "When the user moves it, by dragging it or with the keyboard, in a `reorderable` Listbox. It's already where it was moved to.",
    },
  },
  'slab-number': {
    members: {
      max: "The highest valid value, as a native number input's `max`.",
      min: "The lowest valid value, as a native number input's `min`.",
    },
  },
  'slab-pagination': {
    cssStates: {
      first: "While it's on the first page.",
      last: "While it's on the last page.",
    },
    events: {
      change:
        "When the user goes to another page. Setting `page` doesn't dispatch it.",
    },
  },
  'slab-password-field': {
    cssStates: {
      revealed: 'While the password shows as text.',
    },
    events: {
      'reveal-change':
        'When the user shows or hides the password. Read `revealed` for which.',
    },
  },
  'slab-pin-input': {
    cssStates: {
      complete: 'While every box has a character.',
    },
    events: { complete: 'When the user fills the last box.' },
  },
  'slab-popover': {
    slots: { anchor: 'What opens it, such as a button' },
  },
  'slab-progress': {
    cssParts: { progress: 'The progress bar' },
    cssStates: {
      indeterminate:
        "While it has no `value`, so how far along the task is isn't known.",
    },
  },
  'slab-radio-group-radio': {
    members: { value: "What its Radio Group submits while it's checked." },
  },
  'slab-range-slider': {
    cssStates: {
      dragging: 'While the user drags a thumb.',
    },
    members: {
      max: 'The highest either end can be.',
      min: 'The lowest either end can be.',
      step: "How far apart the values either end can take are, as a native range input's `step`.",
    },
  },
  'slab-rating': {
    cssStates: {
      previewing:
        'While the pointer rests on a rating other than its value, showing what it would change to.',
    },
  },
  'slab-signature-pad': {
    cssStates: {
      drawing: 'While the user draws a stroke on it.',
    },
  },
  'slab-scroll-area': {
    cssParts: {
      horizontal: 'The horizontal scrollbar and its thumb',
      scrollbar:
        "Each scrollbar, the track its thumb moves along. It's hidden while there's nothing to scroll that way.",
      thumb:
        "Each scrollbar's thumb, sized by how much of what's in the viewport is in view. It moves in its scrollbar's padding box, so give the scrollbar a border, not padding, to inset it.",
      vertical: 'The vertical scrollbar and its thumb',
    },
    cssStates: {
      'overflow-x': "While what's in it is wider than its viewport.",
      'overflow-x-end':
        "While there's more to scroll to toward the inline end, such as for a fade at that edge.",
      'overflow-x-start':
        "While there's more to scroll back to toward the inline start.",
      'overflow-y': "While what's in it is taller than its viewport.",
      'overflow-y-end': "While there's more to scroll to below.",
      'overflow-y-start': "While there's more to scroll back to above.",
      scrolling:
        'While it scrolls, and for a moment after, for scrollbars that show only then.',
    },
    events: {
      scroll:
        'As its viewport scrolls, however it\'s scrolled. Like a native "scroll", it doesn\'t bubble.',
      scrollend:
        'When its viewport stops scrolling, in browsers that dispatch a native "scrollend". It doesn\'t bubble.',
    },
  },
  'slab-select': {
    cssStates: {
      'placeholder-shown':
        "While nothing is selected and its placeholder shows, as `:placeholder-shown` matches a native input's.",
    },
    members: {
      defaultValue:
        "The value it selects when none of its Options has `selected`, and goes back to when its form resets. It's the `value` attribute, so setting it sets the attribute, and `value` with it.",
      options: 'Its Options, in order.',
    },
  },
  'slab-sortable-list': {
    events: {
      change:
        'When the user moves an item somewhere else in the list, or drops one in it from, or into, another list in its `group`.',
    },
    members: { items: 'Its items, in order.' },
  },
  'slab-sortable-list-item': {
    cssStates: {
      grabbed: "While it's picked up or dragged.",
    },
  },
  'slab-splitter': {
    cssStates: {
      collapsed: 'While its primary pane is collapsed to `min`.',
      dragging: 'While the user drags its separator.',
    },
    events: {
      change:
        "When the user finishes moving the divider. Setting `value` doesn't dispatch it.",
    },
    slots: {
      primary: 'The pane `value` sizes, before the divider',
      secondary: 'The pane after the divider, which takes the rest',
    },
  },
  'slab-steps': {
    events: {
      change:
        "When the user goes to another Step. Setting `step`, `next()` and `previous()` don't dispatch it.",
    },
    members: { steps: 'Its Steps, in order.' },
  },
  'slab-steps-step': {
    cssStates: {
      complete: 'While its `status` is "complete".',
      current: 'While its `status` is "current".',
      navigable: 'While its Steps is `navigable`, so it can be moved to.',
      upcoming: 'While its `status` is "upcoming".',
    },
  },
  'slab-switch': {
    members: {
      value: "What it submits while it's on, as a native checkbox's `value`.",
    },
  },
  'slab-table': {
    events: {
      change:
        "When the user checks or unchecks a row's check box, or the head row's. Setting a row's `selected` from code doesn't dispatch it.",
    },
    members: {
      columnHeaders: 'Its Column Headers, in order.',
      selectedRow: 'The first selected body row, or `null`.',
      selectedRows: 'Every selected body row, in order.',
    },
  },
  'slab-table-row': {
    cssParts: {
      checkbox:
        'The check box, a native `<input type="checkbox">`: the row\'s own in a body row, or the head row\'s, which selects every row, when its Table is `multiple`',
    },
    cssStates: {
      busy: "While it's `busy`, loading its children.",
      'drop-after':
        'While a row is dragged over it and would be dropped after it.',
      'drop-before':
        'While a row is dragged over it and would be dropped before it.',
      expanded: "While it's expanded, showing its children.",
      grabbed: "While it's dragged.",
      parent: 'While it has children, or is `expandable`.',
      selectable: 'While its Table is selectable, on a body row.',
    },
    events: {
      move: "When the user moves it, by dragging its handle or with the keyboard, in a `reorderable` Table or Data Grid. It's already where it was moved to.",
      toggle:
        "When it expands or collapses, as a `ToggleEvent` with `oldState` and `newState`, as a native `<details>` does. It bubbles, so its Table hears it. Load the children of one that's `expandable` here.",
    },
    members: {
      busy: "Its children are loading. A screenreader waits until it's unset, as `aria-busy` says.",
    },
  },
  'slab-table-cell': {
    cssStates: {
      busy: 'While it has the toggle button and its row is `busy`, loading its children.',
      expanded: 'While it has the toggle button and its row is expanded.',
    },
  },
  'slab-table-column-header': {
    cssStates: {
      ascending: 'While the table is sorted by it, ascending.',
      descending: 'While the table is sorted by it, descending.',
      resizable: "While it's `resizable`.",
      resizing: 'While the user drags its resizer.',
      sortable: "While it's `sortable`.",
    },
    events: {
      resize:
        "As the user changes its column's `width` with the resizer. Setting `width` from code doesn't dispatch it.",
      resizeend:
        'When the user lets go of the resizer, or of a key that resized the column, having changed its `width`. Save the width here.',
      sort: 'When the user presses the button to sort by its column. Set `sort` in your handler.',
    },
  },
  'slab-table-of-contents': {
    events: {
      currentchange:
        'When the link to the section being read changes, as the page scrolls, so `current` is another link or `null`.',
    },
    members: {
      current:
        'The link to the section being read, which has `aria-current="true"`, or `null`, as when the page is scrolled above its first section.',
      items: 'The slotted links, in order.',
    },
  },
  'slab-tabs': {
    events: {
      change:
        "When the user selects another Tab. Selecting one from code doesn't dispatch it.",
    },
    members: {
      panels: 'Its Tab Panels, in order.',
      selectedTab: 'The selected Tab, or `null`.',
      tabs: 'Its Tabs, in order.',
    },
    slots: { tab: 'Its Tabs' },
  },
  'slab-tags-input': {
    cssStates: {
      empty: 'While it has no tags.',
      full: 'While it has `max` tags.',
    },
  },
  'slab-textarea': {
    cssParts: { textarea: 'The textarea' },
    members: {
      cols: "How many characters wide it is, as a native textarea's `cols`.",
      rows: "How many lines tall it is, as a native textarea's `rows`.",
    },
  },
  'slab-timer': {
    cssStates: {
      ended: "While it's at the end of its `duration`.",
      paused: "While it's paused, as a native `<video>` matches `:paused`.",
      playing: "While it's playing, as a native `<video>` matches `:playing`.",
    },
    events: {
      ended:
        'When it reaches the end of its `duration`, after "pause", as a native `<video>`\'s does.',
      pause:
        "When it's paused, by `pause()` or by reaching the end of its `duration`, as a native `<video>`'s does.",
      play: "When `play()` starts it, as a native `<video>`'s does.",
      timeupdate:
        "As the time it shows changes while it plays, as a native `<video>`'s does. Setting `currentTime` doesn't dispatch it.",
    },
  },
  'slab-toast': {
    cssParts: { region: "The region it's shown in" },
    cssStates: {
      open: "While it's shown.",
    },
    events: {
      dismiss:
        "When it's dismissed, by Escape, its timer or `dismiss()`. Cancel it to keep it shown.",
    },
    members: {
      dismiss: 'Hides it.',
      open: "Whether it's shown.",
      show: 'Shows it.',
    },
  },
  'slab-toggle-button': {
    cssParts: { button: 'The button' },
  },
  'slab-toggle-group': {
    members: { buttons: 'Its Toggle Group Buttons, in order.' },
  },
  'slab-toggle-group-button': {
    members: {
      value:
        "What its Toggle Group's `value` and `values` hold while it's pressed.",
    },
  },
  'slab-token-field': {
    cssParts: { textarea: 'The textarea, in front of its copy of the text' },
    events: {
      search:
        "As the user types after a trigger, when `query` changes, for loading the Options that match it, such as from a server. Setting `value` from code doesn't dispatch it.",
    },
    members: {
      options: 'Its Options, in order.',
      rows: "How many lines tall it is at least, as a native textarea's `rows`.",
    },
  },
  'slab-toolbar': {
    members: { items: 'What it moves focus between, in order.' },
  },
  'slab-tooltip': {
    cssParts: { tooltip: 'The tooltip' },
    slots: { anchor: 'What the tooltip describes, such as a button' },
  },
  'slab-tour': {
    cssParts: {
      highlight:
        "An invisible box over the current step's anchor, behind the dialog, that lets clicks through. Outline the anchor with it, or dim the rest of the page with a large `box-shadow`. It's only shown while the step has an anchor.",
    },
    cssStates: {
      anchored:
        'While the current step is beside its anchor, rather than in the middle of the viewport.',
      first: 'While its first step shows.',
      last: 'While its last step shows.',
    },
    events: {
      change:
        "When the user moves to another step with Back or Next. Setting `index` doesn't dispatch it.",
    },
    members: { steps: 'Its Tour Steps, in order.' },
  },
  'slab-transfer-list': {
    cssParts: { group: 'The Listboxes and the buttons' },
    cssStates: {
      'can-add':
        'While Add has Options to move, which are the selected and enabled ones in `source`.',
      'can-add-all':
        'While Add all has Options to move, which are the enabled and shown ones in `source`.',
      'can-remove':
        'While Remove has Options to move, which are the selected and enabled ones in `target`.',
      'can-remove-all':
        'While Remove all has Options to move, which are the enabled and shown ones in `target`.',
    },
  },
  'slab-tree': {
    members: { selectedItem: 'The first selected Tree Item, or `null`.' },
  },
  'slab-tree-item': {
    cssParts: {
      loading:
        "Around the `loading` slot, where its children go, while it's `busy`",
    },
    cssStates: {
      busy: "While it's `busy`, loading its children.",
      'drop-after':
        'While a Tree Item is dragged over it and would be dropped after it.',
      'drop-before':
        'While a Tree Item is dragged over it and would be dropped before it.',
      'drop-inside':
        'While a Tree Item is dragged over it and would be dropped inside it, as its last child.',
      expanded: "While it's expanded, showing its children.",
      grabbed: "While it's dragged.",
      parent: 'While it has child items, or is `expandable`.',
    },
    events: {
      move: "When the user moves it, by dragging it or with the keyboard, in a `reorderable` Tree. It's already where it was moved to, so its `parentElement` and its place among its siblings are where it is now.",
      toggle:
        "When it expands or collapses, as a `ToggleEvent` with `oldState` and `newState`, as a native `<details>` does. It bubbles, so its Tree hears it. Load the children of one that's `expandable` here.",
    },
    members: {
      busy: "Its children are loading. A screenreader waits until it's unset, as `aria-busy` says, and the `loading` slot shows where its children go.",
    },
    slots: {
      loading:
        "Shown where its children go while it's `busy`, such as a spinner or “Loading…”. It's hidden from the accessibility tree, where `aria-busy` says it's loading.",
    },
  },
  'slab-tree-select': {
    cssStates: {
      'placeholder-shown':
        "While nothing is selected and its placeholder shows, as `:placeholder-shown` matches a native input's.",
    },
    events: {
      toggle:
        "When it opens or closes, as a `ToggleEvent` with `oldState` and `newState` that doesn't bubble, as a popover's does. A Tree Item's own \"toggle\", as it expands or collapses, bubbles up through it too, so check that `target` is the Tree Select.",
    },
  },
  'slab-wizard': {
    cssStates: {
      first: 'While its first panel shows.',
      last: 'While its last panel shows.',
    },
    events: {
      change:
        "When the user moves to another panel with Back, Next, Enter or a Step's button. Setting `step`, `next()` and `previous()` don't dispatch it.",
    },
    members: { panels: 'Its Wizard Panels, in order.' },
  },
};

// What a subclass inherits is described as its superclass's is, such as
// Drawer's `close()` as Dialog's.
const descriptionOf = ({
  inheritedFrom,
  kind,
  name,
  superTagName,
  tagName,
}: {
  inheritedFrom?: { name: string };
  kind: Kind;
  name: string;
  superTagName?: string;
  tagName: string;
}) => {
  return (
    own[tagName]?.[kind]?.[name] ??
    (inheritedFrom && superTagName
      ? own[superTagName]?.[kind]?.[name]
      : undefined) ??
    shared[kind][name]
  );
};

/**
 * Describes what the source leaves undescribed.
 *
 * A member's JSDoc and a slot or part's comment come first. This fills in the
 * rest, mostly what many elements share, so every attribute, property, method,
 * event, slot and part on a component's page says what it is. A test fails on
 * anything left blank.
 */
export default () => {
  return {
    name: 'add-descriptions',
    packageLinkPhase({
      customElementsManifest,
    }: {
      customElementsManifest: Package;
    }) {
      const tagNames = new Map<string, string>();

      for (const module of customElementsManifest.modules) {
        for (const declaration of module.declarations ?? []) {
          if ('customElement' in declaration && declaration.tagName) {
            tagNames.set(declaration.name, declaration.tagName);
          }
        }
      }

      for (const module of customElementsManifest.modules) {
        for (const declaration of module.declarations ?? []) {
          if (!('customElement' in declaration) || !declaration.tagName) {
            continue;
          }

          const tagName = declaration.tagName;

          const entries: [
            Kind,
            {
              description?: string;
              inheritedFrom?: { name: string };
              name?: string;
            }[],
          ][] = [
            ['members', declaration.members ?? []],
            ['events', declaration.events ?? []],
            ['slots', declaration.slots ?? []],
            ['cssParts', declaration.cssParts ?? []],
            ['cssStates', declaration.cssStates ?? []],
          ];

          for (const [kind, list] of entries) {
            for (const entry of list) {
              // Empty as well as missing, since `add-slots` sets an empty
              // description on a slot without a comment.
              if (entry.name !== undefined && !entry.description) {
                entry.description = descriptionOf({
                  inheritedFrom: entry.inheritedFrom,
                  kind,
                  name: entry.name,
                  superTagName: entry.inheritedFrom
                    ? tagNames.get(entry.inheritedFrom.name)
                    : undefined,
                  tagName,
                });
              }
            }
          }

          // An attribute is described as its property is.
          for (const attribute of declaration.attributes ?? []) {
            attribute.description ??= declaration.members?.find(({ name }) => {
              return name === attribute.fieldName;
            })?.description;
          }
        }
      }
    },
  };
};
