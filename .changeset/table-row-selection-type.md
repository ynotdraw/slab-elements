---
'slab-elements': patch
---

Table Row's published types declare `TableRowSelection` again. 1.2.0 left it out of `table.row.class.d.ts` while `privateSetSelection()` still named it, so a project that type-checks with `skipLibCheck: false` failed with "Cannot find name 'TableRowSelection'".
