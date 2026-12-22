# October 13-14 desktop checks

The installed Windows app opened saved projects through the registered file association. Save As, cancellation and overwrite confirmation were exercised with native dialogs. A failed save to a read-only destination preserved the file and pending edits.

Two small two-part projects were imported, exported and opened in the custom U1 build of OrcaSlicer. One used a single color and the other used two. After saving, reopening and saving again, the used part colors, tool assignments and geometry still matched. Both projects generated extrusion moves for the expected tools.

The useful comparison is the mapping of the slots in use. OrcaSlicer can expand the palette to four slots during a save, so counting all entries gives a misleading failure. This was a software check. It did not establish physical print quality.

These checks cover the tested Windows setup and sample projects. Other printers and versions, clean-machine installation and physical prints still need separate verification.
