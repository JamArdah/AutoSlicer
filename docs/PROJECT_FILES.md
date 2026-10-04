# Editable AutoSlicer projects

Use the File menu's **Save Project** (Ctrl+S) to choose a `.autoslicer` file. Later saves update that file; **Save Project as...** (Ctrl+Shift+S) chooses a different destination. **Open Project...** (Ctrl+O) restores a saved project. New Project uses Ctrl+N. Import a model before saving.

The file embeds the original STL/3MF model, numeric Move/Rotate/Scale transform, orientation confirmation, print description and follow-up answers, unfinished prompt, selected presets and pass, review goal/pass, exact Manual Overrides, selected Orca profile references and bed, and the latest historical mock review. Reopening does not need the original model's old location. Custom preset definitions, conversation messages, temporary workflow animations, preferences/privacy toggles, and viewer camera are not stored.

AutoSlicer checks saved profile references against its separately connected local Orca installation. Exact ID/name matches are preferred; a unique compatible name can match a relocated profile. Missing or ambiguous profiles are left unselected and reported. Saved references remain available when resaving before they can be resolved. Choose replacements in Orca setup. Source profiles are re-read, including when reopening a project whose selected profiles match the existing selection. Project contents cannot choose an executable or config directory.

Historical reviews show their timestamp and registry version. They are read-only snapshots until the mock review is rerun; model/profile/override changes invalidate the live result. Only synthetic preview setting values and unknown base key names are saved in the report, not full real profile values. Saved exact override values are checked for supported registry types, matching text/value, hard bounds, and required risk acknowledgement before restoration. Current printer limits are checked when saving or rerunning after local profile resolution.

An asterisk beside the title marks unsaved work. New, Open, model replacement/removal, Quit, and native window close offer Save and continue / Discard changes / Cancel. Cancelling a save or encountering a write error does not discard the project. Invalid project archives are decoded and validated before the current project is replaced. Model replacement failures retain the previous model and editable inputs. Native writes use a temporary file and rename; Save overwrites only a destination opened or saved in the current session. Orca installation/config folders and reference directories are protected from writes.

The version-1 format is a local ZIP with `manifest.json` and exactly one `model.stl` or `model.3mf`. The model SHA-256 detects changed/corrupt embedded bytes; this is not a signature or encryption. Projects contain model/goal data and profile identifiers, which can include local profile paths. Store/share them accordingly. No AI/network upload is performed. Archive and original model limits are 64 MB; metadata is limited to 1 MB. Unknown versions, unexpected entries, unsafe filenames, duplicate overrides, invalid transforms, and oversized entries are rejected.

`.autoslicer` is separate from an Orca `.3mf` export. Export 3MF still generates an experimental, unchanged-base-profile project. Restoring a `.autoslicer` does not resolve the existing Orca GUI import crash or enable real AI, billing, slicing, or printing.

In a browser, Save requests a download and cannot overwrite a chosen path or confirm that a file reached disk. It keeps the project dirty; Save and continue does not discard it on that unconfirmed download. Verify the file yourself, then choose Discard to continue. Use the desktop app for normal Save/Open behavior. No autosave, recovery after a crash, recent-files list, file association, migration, or automatic reopening is implemented.

## Verification

`npm run test:project` checks a complete STL project round trip, corrupt/unsafe/unsupported archive rejection, and local profile matching. Existing export, registry, and scanner tests also pass. `cargo test --manifest-path src-tauri/Cargo.toml` checks native file overwrite/read and protected destinations. TypeScript checking and the desktop/NSIS debug build pass.

No apps were opened or controlled during this background implementation. Native dialog cancellation, unsaved-change button flows, title/layout, close protection, and reopening an embedded 3MF still require desktop interaction checks. Library/storage tests and packaging are verified; GUI interaction is not claimed as verified.
