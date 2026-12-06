---
'slab-elements': minor
---

Adds column resizing to Table and Data Grid. A `resizable` Column Header ends with a resizer that's dragged, or moved with the arrow keys, Home and End, to set its column's new `width` in pixels, between its new `min-width` (50 by default) and `max-width`. The resizer is a visually hidden range input, so screenreaders read it as a slider named "Resize" and the column's name, with the width as its value. In a Data Grid, Enter on the Column Header moves into the resizer and Escape moves back out. Column Headers dispatch "resize" as the width changes and "resizeend" when the user lets go, which is when to save it. `width` also works on Column Headers that aren't resizable, to set a column's width. Word the resizer with `resizeLabel` and `widthLabel`, or `tableResizeColumn` and `tableColumnWidth` in `registerStrings()`.
