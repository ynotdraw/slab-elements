---
'slab-elements': minor
---

New components: Draggable (`slab-draggable`) and Drop Zone (`slab-drop-zone`), for drag and drop beyond reordering, such as moving a card between the columns of a board.

- Drag a Draggable by its handle, a `<button>`, with a mouse or a finger, and it follows the pointer. Or press Space or Enter on the handle to pick it up, the arrow keys to move between the Drop Zones that take it, Space or Enter to drop it, and Escape to cancel. Screenreaders hear each step.
- Both dispatch the drag events native drag and drop does, as `DragEvent`s with a `DataTransfer`, however the drag is made: "dragstart" and "dragend" on the Draggable, and "dragenter", "dragover", "dragleave" and "drop" on Drop Zones. Set what's dragged with `dataTransfer.setData()` in "dragstart", and read it with `getData()` in "drop".
- Neither moves anything. Do what a drop means in the Drop Zone's "drop". "dragend"'s `dataTransfer.dropEffect` says whether the Draggable was dropped.
- A Drop Zone takes what matches its `accept`, a comma-separated list of data types such as "application/x-task" or "text/*", and sets its `drop-effect` ("move", "copy" or "link") as the drag's `dropEffect`. It also takes native drags from outside Slab, such as a link from another window. Style it with `:state(droppable)` and `:state(over)`, and a Draggable with `:state(grabbed)`.
- Word what screenreaders hear with `instructions-label` and the `grabbedLabel`, `overLabel`, `droppedLabel`, `canceledLabel` and `noDropZonesLabel` functions, or with the `draggable*` strings in `registerStrings()`.
