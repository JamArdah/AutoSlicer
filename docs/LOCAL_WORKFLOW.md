# Local workflow and registry integration

AutoSlicer remains an offline desktop companion. No AI provider calls, uploads,
payments, key storage, slicing, or printer communication were added.

## From model to slice

1. [Connect OrcaSlicer](ORCA_CONNECTION.md) and select the printer, process and filament profiles. If a custom installation is missing, enter its paths manually.
2. Load an STL or 3MF and [check the transformed model](MODEL_ANALYSIS.md). For multiple materials, check [which filament uses each nozzle](MULTICOLOR_SUPPORT.md).
3. [Save an editable project](PROJECT_FILES.md) if you need to return to this setup. Export a separate 3MF for OrcaSlicer. Reopen it there and check placement, part colors and tool assignments before slicing.
4. Treat the bundled [validation examples](VALIDATION_WORKFLOW.md) as a preview. They cannot change real exports. Cloud AI and billing are outside the implemented local workflow.

## Privacy and preferences

First launch requires accepting the versioned Privacy & AI Data Use notice.
Full Model AI Analysis and Text Summary Only are saved choices; both currently
keep everything local. Photo analysis and both sharing options default off and
are future preferences only. A future upload requires separate explicit consent.
Withdrawing agreement pauses the workspace while retaining the current project.
Theme, default print goals, default depth, recovery, and local-lesson choices are
saved on this device. New model imports use defaults; saved projects retain their
own inputs. No provider credentials can be saved.

## History and feedback

Every successful desktop export (or browser download request) stores an exact
3MF copy, an editable AutoSlicer snapshot, and a bounded report in IndexedDB.
History shows actual records instead of demo prints. Reports include selected
profiles/nozzle/material/bed, goals/answers, dimensions/transform, presets/depth,
analysis preference, exact overrides, validation outcomes, compatibility changes,
registry/version information, and unknown key names. AI model/cost fields remain
unavailable placeholders. A synthetic or historical preview is not an applied
production decision; the report identifies which mode generated the export.

Use result/date/search filters, reopen the exact generated 3MF, reopen an editable
snapshot, inspect/download the report, or delete individual records. Windows
history opening restores a managed app-data copy then passes only its path to
Orca. Deleting the record also deletes that managed cache copy, subject to file
locks; the user's separately exported file remains their file.

Good/bad feedback supports tags, the documented sixteen failure categories,
severity, timing, likely cause, notes, and user-selected local/possible logic
error/uncertain classification. Optional PNG/JPEG/WebP photos stay local (five
maximum, 5 MB each). Selecting new photos replaces old attachments. Saved photos
can be downloaded. Photo-analysis requests remain unavailable preferences and
never trigger uploads. There is no automatic cause diagnosis or learning.

Users can explicitly keep a lesson from feedback or enter one under Learned
Preferences (also accessible in Settings → History & Feedback). Lessons can be
edited, enabled/disabled, or deleted. Enabled notes enter mock request context;
the mock provider does not interpret them into automatic setting changes.

## Recovery and recent projects

With recovery enabled, unsaved edits produce a separate local `.autoslicer`
snapshot after a two-second quiet period. Writes are bounded and transactional;
failure is reported without replacing the last successful copy. On the next
launch, choose Recover or Discard. Recovery is never automatic and never
overwrites a user-selected saved file. The most recent copy can lag current
edits, and recovery cannot guarantee protection against disk/storage failure.

Successful saves and explicit file opens keep up to ten recent local snapshots.
Reopening a local recent/history/recovery snapshot uses Save As rather than
authorizing overwrite of its original path. Browser downloads remain unconfirmed
and never authorize automatic discard. Native Save/Discard/Cancel guards remain.

Data uses the app's WebView local storage/IndexedDB, not the Orca configuration.
It is not encrypted. Browser previews have separate storage per origin from the
desktop app. Storage quota/full disk, deleting WebView data, uninstalling, or
changing app identity can remove local copies. Back up important `.autoslicer`
files yourself. The Windows installer registers [editable projects](PROJECT_FILES.md) with AutoSlicer. Cloud sync and multi-window merging are unavailable.

## Drop-in registry

Settings → Advanced / Developer accepts an 8 MB maximum JSON bundle containing
`metadata` (the registry metadata document) and `entries` (the entry array).
The existing `setting.schema.json` defines setting guidance, tiers, descriptions,
units, ranges, and relationships. The full production registry has not been
provided and is not invented here. The bundled five definitions stay synthetic.

Production entries require explicit `orca_format`: `native`, `string`,
`percent-string`, `boolean-string`, or `single-string-list`. List settings use
`native`; other unusual encodings need an explicitly implemented formatter.
Production metadata must declare `supported_orca_versions` as exact
major.minor.patch versions. If Windows version resources are absent, confirm the
version shown in Orca's About dialog under Orca setup. Reconfirm after updates;
this is a user assertion, not automatic installation certification.

Executable `constraints` contain `key`, `operator` (`eq`, `ne`, `gte`, `lte`),
`value`, and optional `when_value`. The condition applies to the changed setting's
value; the comparison applies to the referenced setting's final typed value.
Unimplemented dependency/conflict annotations hold changes instead of guessing
their meaning. Printer ratio rules cover their declared printer reference.
Sensitive automatic recommendations are held for exact Manual Overrides. Project
identities, nozzle selection, and transport metadata cannot be optimized. Unknown
settings remain unchanged. Numeric production definitions require declared hard
or printer limits. This is a bounded rule evaluator, not a full constraint solver.

A production registry enables offline common-value mock recommendations. To
export them, run a fresh review then choose Apply validated changes. The exporter
checks supported versions and revalidates recommendations and exact overrides
against the final profile values before serializing. Invalid overrides block the
export. Production overrides cannot be silently ignored in a base export.
Synthetic keys are rejected from this path. No full setting registry, production
AI quality, or broad Orca compatibility is claimed.

## Checking a change

Run `npm test` from the project root for the offline suite. Use `npm run test:project` for save and reopen changes, `npm run test:orca` for scanning or `npm run test:export` for 3MF output. For desktop changes, repeat the affected action in the installed app.

## Earlier verification

The original 24 offline checks included an import → mock → validated
override → generated 3MF controlled fixture. It verifies exact percent/boolean
serialization, protected overrides, dependency blocking, unsupported versions,
synthetic export rejection, unchanged profiles/unknown values, corrupt projects,
privacy defaults, and photo boundaries. This fixture is not a supplied production
registry. TypeScript checking and two native storage tests also pass. The locked-target
save regression verifies that a failed replacement retains the original bytes.

The workflow hardening pass adds project-owned overrides, persisted custom presets,
current-state progress and summaries, native modal focus/scrolling, successful-feedback
field cleanup, readable reports, compatible-profile preservation, and enabled/account
filtering. These results cover headless and command-line checks.

Headless Edge checked first-run consent, preference persistence, owned-model
recovery, a real A1/PLA/Standard base export/history record, feedback/photo/lesson
storage, reload persistence, editable history reopening, and recent snapshot
saving. Development hot reload briefly produced stale-context errors; full reload
of current code renders without application errors. That pass did not exercise native dialogs, opening history in the Orca GUI or desktop production registry import and export. No screen control was used.

Later Windows checks exercised native save and open dialogs. Two sample projects survived a custom U1 save and reopen with the used part colors and tool assignments intact. Physical prints remain unverified.
