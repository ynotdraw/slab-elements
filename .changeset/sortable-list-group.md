---
'slab-elements': minor
---

Sortable List has a `group` attribute. Sortable Lists with the same `group` trade items, like the columns of a board.

- Drag an item over another list in the group and it moves there, landing where the pointer is among that list's items.
- With the keyboard, Left Arrow and Right Arrow move a picked up item to the previous or next list in the group, in page order. They're swapped when text runs right to left.
- When an item is dropped in another list, both lists dispatch "change". Escape puts it back in the list it came from.
- Screenreaders hear "Walls moved to Done, position 1 of 2" and so on, which you can reword with `movedToListLabel`, or with `sortableListMovedToList` in `registerStrings()`. A grouped list's handles are described with the left and right arrow keys too (`sortableListGroupInstructions`).
