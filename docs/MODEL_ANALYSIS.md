# Offline model analysis

AutoSlicer checks the current, transformed model locally. Expand **Model analysis** in the viewer or assistant, or in the export dialog. Results are advisory; they do not change geometry, profiles, paint, orientation, or settings. Export does not require a successful geometry analysis. Review and slice in Orca.

## Measurements and warnings

- Coordinates are a detached snapshot in millimeters, with printer Z up and the plate at Z=0. Indexed and non-indexed geometry, component transforms, source units, movement, rotation, and nonuniform scale are included.
- Surface area and dimensions use all triangles. Near-plate contact sums triangle XY projections only when all three vertices are within 0.02 mm of the plate. This is an estimate, not first-layer slicing or a union of overlapping surfaces. Curved/pointed bottoms may have little or no planar contact.
- Within each mesh, positions are quantized at 0.00001 mm for connectivity. Edge-connected shells, open edges, edges shared by more than two triangles, inconsistent edge winding, and degenerate/sub-resolution triangles are counted. Distinct parts are not welded or repaired. Multiple shells can be intentional; a floating shell has its lowest vertex above the 0.02 mm contact tolerance and may still attach to another part.
- Shell volume is a signed-tetrahedron estimate, centered to reduce numerical cancellation. It is unavailable for open, inconsistent, non-manifold, zero-volume, degenerate or ambiguous multi-shell meshes. Separate valid mesh volumes are summed without resolving overlaps. It is not filament consumption or certified solid volume.
- Overhang screening measures downward-facing surface at or beyond 45 degrees from vertical, above the plate, using reliable closed-shell winding. Globally reversed winding is normalized in the analysis copy. Mixed signs in a mesh can represent cavity surfaces; those meshes are excluded rather than guessing their orientation. Open/ambiguous shells cannot produce an all-clear angle verdict. The fixed angle is a screening threshold, not a material-specific support requirement or bridge detector.
- Up to 256 deterministic surface-centroid rays travel inward to an opposite-facing surface in the same connected shell. Near/tangent/other-part hits are excluded. A sampled path shorter than the largest selected nozzle diameter raises a possible thin-wall/detail warning. The reference follows the project's assigned physical nozzles; it is unavailable without a printer. No guarantee is made that every thin feature is sampled or that a feature narrower than a nozzle cannot print.
- No measurable planar contact, contact below 2% of the rectangular footprint, below-plate geometry, elevated geometry and height above three times the narrow horizontal dimension produce advisory warnings. These thresholds are disclosed heuristics, not adhesion or stability simulations.

## Workflow and performance

Analysis starts after a 200 ms quiet period. A separate module worker keeps topology and ray checks off the UI thread; edits terminate the preceding worker and immediately hide stale results. Opening an editable project or recovery copy regenerates analysis from its geometry. Changing assigned nozzle diameters regenerates the reference and warnings.

Full topology/BVH checks are bounded to 150,000 triangles. Larger supported imports retain dimensions, area, and near-plate contact; unavailable checks are identified explicitly. A 15-second wall-clock limit or worker failure shows limited analysis and a Retry action. Interrupted browser navigation can consume that budget. Failure does not remove the model or block preparation.

The ray accelerator is the existing `three-mesh-bvh` 0.7.8 installation, now declared directly. It builds only on detached positions, using indirect indexing so source triangle order and painting are untouched. No additional package was downloaded.

The offline provider receives the structured result as context but continues to select mock common values; it makes no geometry-derived setting or orientation decisions. Export history and downloadable reports include the analysis state captured when export started, including pending/limited status. The editable file does not trust stored analysis; it is recomputed on reopen.

## Explicit limits

Self-intersections, intersections between parts, nested cavity semantics, exact first-layer contact, complete wall-thickness maps, support placement, actual bridge spans and extrusion-resolution prediction are not implemented. These checks cannot certify printability. No slicing, automatic mesh repair, geometry upload, AI call or printer communication occurs. Large-model limited coverage and missing measurements must remain visible to a future AI provider.

## Verification

Ten focused geometry regressions cover known box/plate/sphere metrics, imported STL axes and transformations, colored production 3MF units/components/paint preservation, separate/floating shells, open/non-manifold/inconsistent/reversed winding, degenerate and oversized analysis inputs, angle boundaries and ambiguous cavity winding. The full suite has 45 passing Node checks. Headless UI checks exercise clean startup/recovery, real Move/Reset/Scale, printer reference, warnings, export/report integration, and both themes; final results are recorded in the implementation log.

Independent mathematical/algorithm references: [Three.js Ray API](https://threejs.org/docs/pages/Ray.html), [three-mesh-bvh documentation](https://github.com/gkjohnson/three-mesh-bvh), and [CGAL mesh-processing concepts](https://doc.cgal.org/latest/Polygon_mesh_processing/index.html). No CGAL or Orca implementation is copied or required.
