# VoiceOver findings

What VoiceOver in Safari says that it shouldn't, or doesn't say that it
should, as Slab's [VoiceOver checks](README.md) found it. Every step here has
a `known` note in [`scripts.json`](scripts.json), so the nightly run reports
it without failing. When one is fixed, its note comes off, and the run fails
if it comes back.

These came from automated runs on GitHub's macOS 15 runners, not from
someone listening. Each is a lead until someone has listened to it by ear and
compared it with the native element it's built on. Some will turn out to be
how Safari or VoiceOver behaves, which Slab can't change. We aren't screen
reader specialists, so if you rely on one and something here is wrong, or
missing, please
[open an accessibility issue](https://github.com/ynotdraw/slab-elements/issues/new?template=accessibility.yml).

Last updated December 26, 2026.

## Likely Slab's to fix

None right now.

## Heard in some runs and not others

| Component                               | Step                              | What VoiceOver does when it misses                                                              |
| --------------------------------------- | --------------------------------- | ----------------------------------------------------------------------------------------------- |
| Combobox, Select, Tree Select           | Opening the list or tree          | Says it opened, but not its first or selected item.                                             |
| Menu, Menubar                           | Opening a menu or a submenu       | Says it opened, but not its first item.                                                         |
| Grid List                               | Right Arrow to a button in a row  | Reads only VoiceOver's hint for a button, not its name.                                         |
| Calendar                                | Right and Down Arrow between days | Says nothing as the active day moves.                                                           |
| Color Area, Image Compare, Range Slider | Arrow keys                        | Says nothing as the value changes. Other sliders say theirs.                                    |
| Checkbox, Color Slider, Grid List       | Space, Left Arrow                 | Says nothing as a check box, a value or a row's selection changes.                              |
| Native SVG                              | Moving to and from it             | Starts one element earlier or later, so its text or its name isn't in the step that expects it. |
| Token Field                             | Enter to add a token              | Reads the field again, but not that the token was added.                                        |
| Password Field                          | Tab                               | Reads only Safari's hint about its autofill menu, over the field's name.                        |
| Editable                                | Enter to edit                     | Reads only the first word of the value, not the field's name.                                   |
| Search Field                            | Typing                            | Reads only its hint for a text field, not what was typed.                                       |
| Time Field                              | Up Arrow on the hour              | Says nothing as the hour changes.                                                               |

The two rows about changing values and selections, and Native SVG's, go by the
Mac: one that misses a step misses it both times, and the others in its row too,
though every Mac has the same versions of macOS and Safari. Checkbox is a native
`<input type="checkbox">`, and the SVG has none of Slab in it.

A miss that comes and goes can be VoiceOver's timing, or a real race in how
Slab announces a change. These need someone to listen.

## Probably Safari or the test

| Component                                                                       | Step              | What VoiceOver does                                                                                                                                                                                       |
| ------------------------------------------------------------------------------- | ----------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Date Field, Date Range Field, Date Time Field, Time Field, and the date pickers | Tab               | Reads only the first part, such as "10 month stepper", not the field's name. All are built on Safari's own date and time inputs. In a Form, an empty date's error isn't read either, for the same reason. |
| Slider                                                                          | End, then Home    | End moves VoiceOver to the description, and Home to the top of the page, though the value changes. A native range input does the same, and Slider is one.                                                 |
| Accordion, Disclosure                                                           | Enter             | Says nothing as it opens or closes, though the state is right when it's next read. Both are a native `<details>`, which does the same on its own.                                                         |
| Toggle Button, Toggle Group, Password Field, Keyboard Shortcut                  | Pressing a toggle | Says nothing as it's pressed or released, though the state is right when it's next read. A native button with `aria-pressed` does the same.                                                               |
