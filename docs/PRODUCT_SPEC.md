# AutoSlicer product roadmap

AutoSlicer prepares a project for OrcaSlicer. The user chooses the printer, materials and process, checks the result in OrcaSlicer and decides whether to print. See the [local workflow](LOCAL_WORKFLOW.md) for what works today.

## What ships today

- Inspect STL or 3MF geometry locally, arrange the model and review material assignments. [Model analysis](MODEL_ANALYSIS.md) explains what the measurements can establish.
- Save an editable [AutoSlicer project](PROJECT_FILES.md). Export a separate 3MF for OrcaSlicer and check the part colors and tool assignments after reopening it.
- Try recommendations with the offline mock provider. The [validation examples](VALIDATION_WORKFLOW.md) exercise a small set of rules. They do not change production exports.

## Proposed work

These ideas are uncommitted. Each needs its own evidence before it becomes part of the user guide.

| Goal | What would demonstrate progress |
| --- | --- |
| Broader printer support | Reopen and slice representative projects in each supported version. Verify physical material routing separately from the preview. |
| Useful optimization | Compare suggested settings against a known baseline for quality, strength, time and material. Show the proposed changes, rationale and tradeoffs before applying them. |
| Reliable recommendations | Validate each suggestion against a real setting registry, printer limits and interactions with other settings. Reject unavailable or unsafe options and preserve manual choices. |
| Feedback across projects | Let users review, correct and remove lessons derived from local print history. Check that they apply only to compatible setups. |

The original proposal also explored staged analysis, hosted and user-supplied providers, local models and paid usage. None of those services is enabled. Any future online mode needs an explicit choice of what leaves the machine, a cost preview where applicable and a working offline path.
