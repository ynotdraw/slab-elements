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

Last updated December 4, 2026.

## Likely Slab's to fix

| Component                     | Step                              | What VoiceOver does                                                                                                                                                                                |
| ----------------------------- | --------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Toast                         | Enter on a button that shows one  | Says nothing. "Pour saved" is only read once F6 moves to it.                                                                                                                                       |
| Copy Button, in the Grid List | Enter                             | Says nothing. "Copied" is never read.                                                                                                                                                              |
| Command Palette               | Type a query that matches nothing | Says nothing. "No commands match" isn't read.                                                                                                                                                      |
| Tree                          | Enter on an item                  | Says nothing as the item becomes selected.                                                                                                                                                         |
| Range Slider                  | Home on the maximum thumb         | Says nothing. The thumb moves, but the new value isn't read. Range Slider handles Home itself, so VoiceOver stays on the thumb, where a native range input's Home moves it to the top of the page. |

Toast and Copy Button both announce through a `role="status"` live region,
so they may be one bug. Command Palette announces through Slab's shared
announcer instead. Its announcement was fixed once, after a manual check, so
it may have come back.

## Heard in some runs and not others

| Component | Step                                  | What VoiceOver does when it misses                                       |
| --------- | ------------------------------------- | ------------------------------------------------------------------------ |
| Combobox  | Down Arrow to open the list           | Says the list opened, but not its first Option.                          |
| Listbox   | Space on an Option                    | Says nothing as it becomes selected.                                     |
| Menu      | Right Arrow on an item with a submenu | Says "Export report expanded submenu", but not the submenu's first item. |
| Grid List | Right Arrow to a button in a row      | Reads only VoiceOver's hint for a button, not its name.                  |
| Calendar  | Right and Down Arrow between days     | Says nothing as the active day moves.                                    |

A miss that comes and goes can be VoiceOver's timing, or a real race in how
Slab announces a change. These need someone to listen.

## Probably Safari or the test

| Component                    | Step           | What VoiceOver does                                                                                                                                       |
| ---------------------------- | -------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Date Field, Date Range Field | Tab            | Reads only "10 month stepper", not the field's name. Both are built on Safari's own date input.                                                           |
| Hover Card                   | Tab            | Leaves the page instead of reaching the link. It reaches the link when someone tries it by hand, so this is likely the check, not the Hover Card.         |
| Slider                       | End, then Home | End moves VoiceOver to the description, and Home to the top of the page, though the value changes. A native range input does the same, and Slider is one. |
