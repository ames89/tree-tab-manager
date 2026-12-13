# Icon font subset

`public/fonts/material-symbols-rounded.woff2` contains only the ligatures used by the M3 plan:

open_in_new folder horizontal_rule sticky_note_2 description content_copy undo vertical_align_top save unfold_more unfold_less backup info help settings chevron_right expand_more lock check_circle close delete edit upgrade public arrow_drop_down add remove check search warning error

An icon not in this list renders as plain text. To add one: take `material-symbols-rounded.woff2` from the `material-symbols` npm package, subset it to the glyphs + their `liga` ligatures (pyftsubset keeps *every* ligature spellable from the kept letters, so prune GSUB to the wanted names first), keep the variable axes (FILL, wght, GRAD, opsz).
