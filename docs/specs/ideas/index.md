# Ideas

Ideas not yet agreed as this repository's work. An entry takes no ID and no
state, and does not authorize starting anything. An idea that needs more than
its row has a page in this folder, named after the row and linked from its
**Idea** cell. Promoting one moves its page, or its row's summary, into a new
epic or feature and deletes both; a dropped idea's row and page are deleted too.

[Back to the specs](../index.md)

| Idea | Summary | Source |
| -- | -- | -- |
| Grid state block lines up with the header | The grid's empty, loading and error block sits 8 px inside the header on each side, because `.rnf-grid-state` has the cells' inline padding (`--rnf-grid-cell-padding-x`) around a block with an edge of its own. Rows are not affected. Removing that inline padding would line the edges up, but would also move content an application puts in the empty and error slots. Cosmetic only. | consumer finding, 2026-12-27 |
