---
'slab-elements': minor
---

New component: Date Time Picker (`slab-date-time-picker`), a Date Time Field with a button that opens a Calendar and a time input in a popover, as Date Picker does for a date.

- It's Date Time Field, so the value, the time zone select, validity and the form work the same.
- Picking a day keeps the value's time, and changing the time keeps its day. The picker stays open until Escape or a click outside.
- `open`, `showPicker()`, `hidePicker()`, "beforetoggle" and "toggle" work as on Date Picker, and so do `months`, `week-start` and `isDateUnavailable`.
- Name the button with `button-label` and the time input with `time-label`, or with `dateTimePickerButton` and `dateTimePickerTime` in `registerStrings()`.
