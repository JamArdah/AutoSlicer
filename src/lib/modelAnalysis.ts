import { BufferAttribute, BufferGeometry, DoubleSide, Ray, Vector3 } from 'three';
import { MeshBVH } from 'three-mesh-bvh';

export type AnalysisMesh = { positions: Float64Array };
export type AnalysisInput = { meshes: AnalysisMesh[]; nozzleDiameters: number[] };
export type ModelAnalysis = {
  version: 1; dimensionsMm: number[]; surfaceAreaMm2: number; volumeMm3: number | null;
  bedContactMm2: number; overhangAreaMm2: number | null; shellCount: number | null;
  floatingShells: number | null; boundaryEdges: number | null; nonManifoldEdges: number | null;
  inconsistentEdges: number | null; degenerateTriangles: number; thicknessSamples: number;
  minimumSampledThicknessMm: number | null; thinSampleCount: number; nozzleReferenceMm: number | null;
  traits: string[]; warnings: { code: string; message: string }[]; limitations: string[];
};
export const contactToleranceMm = 0.02;
const weldToleranceMm = 0.00001;
// ponytail: topology/BVH are bounded to 150k triangles; larger models retain basic metrics, not a sampled safety verdict.
export const maximumTopologyTriangles = 150000;
const maximumThicknessSamples = 256;

/** Input is a detached snapshot in millimeter printer coordinates: Z up, plate Z=0. */
export function analyzeModel(input: AnalysisInput): ModelAnalysis {
  const count = input.meshes.reduce((n, m) => n + m.positions.length / 9, 0);
  if (!count || count > 500000 || input.meshes.length > 10000 || input.meshes.some(m => m.positions.length % 9 || m.positions.some(v => !Number.isFinite(v)))) throw new Error('Invalid or oversized analysis geometry.');
  const nozzles = input.nozzleDiameters.filter(n => Number.isFinite(n) && n > 0 && n <= 10);
  const reference = nozzles.length ? Math.max(...nozzles) : null;
  const result: ModelAnalysis = { version: 1, dimensionsMm: [], surfaceAreaMm2: 0, volumeMm3: null,
    bedContactMm2: 0, overhangAreaMm2: null, shellCount: null, floatingShells: null,
    boundaryEdges: null, nonManifoldEdges: null, inconsistentEdges: null, degenerateTriangles: 0,
    thicknessSamples: 0, minimumSampledThicknessMm: null, thinSampleCount: 0, nozzleReferenceMm: reference,
    traits: [], warnings: [], limitations: [
      'Advisory geometry checks only. Supports, bridges and printability must be reviewed after slicing in Orca.',
      'Self-intersections, overlapping parts and nested cavities are not resolved; shell volume is not filament usage.',
      'Bed contact sums projected triangles within 0.02 mm of the plate; overlapping contact is not unioned.',
      'Thickness uses at most 256 inward surface samples. Small details may be missed; no global minimum is certified.'
    ] };
  const warn = (code: string, message: string) => result.warnings.push({ code, message });
  const lower = [Infinity, Infinity, Infinity], upper = [-Infinity, -Infinity, -Infinity];
  for (const { positions } of input.meshes) for (let i = 0; i < positions.length; i++) { const axis = i % 3; lower[axis] = Math.min(lower[axis], positions[i]); upper[axis] = Math.max(upper[axis], positions[i]); }
  result.dimensionsMm = upper.map((v, i) => v - lower[i]);
  const center = new Vector3(...upper.map((v, i) => (v + lower[i]) / 2) as [number, number, number]);
  const topology = count <= maximumTopologyTriangles;
  let volume = 0, allVolumeValid = topology, overhang = 0, orientedArea = 0;
  let totalShells = 0, floating = 0, boundary = 0, nonManifold = 0, inconsistent = 0;
  const a = new Vector3(), b = new Vector3(), c = new Vector3(), ab = new Vector3(), ac = new Vector3(), normal = new Vector3();
  const allPositions = topology ? new Float32Array(count * 9) : null;
  const normals = topology ? new Float64Array(count * 3) : null;
  const componentIds = topology ? new Int32Array(count).fill(-1) : null;
  const oriented = topology ? new Uint8Array(count) : null;
  let offset = 0;
  for (const { positions } of input.meshes) {
    const triangles = positions.length / 9;
    const parents = topology ? Int32Array.from({ length: triangles }, (_, i) => i) : null;
    const find = (i: number): number => { while (parents![i] !== i) { parents![i] = parents![parents![i]]; i = parents![i]; } return i; };
    const ids = new Map<string, number>();
    const edges = new Map<string, { first: number; count: number; direction: number }>();
    const invalid = new Uint8Array(triangles);
    const areas = new Float64Array(triangles), volumes = new Float64Array(triangles), minima = new Float64Array(triangles);
    for (let t = 0; t < triangles; t++) {
      const start = t * 9;
      a.fromArray(positions, start); b.fromArray(positions, start + 3); c.fromArray(positions, start + 6);
      ab.subVectors(b, a); ac.subVectors(c, a); normal.crossVectors(ab, ac);
      const twiceArea = normal.length(); areas[t] = twiceArea / 2; minima[t] = Math.min(a.z, b.z, c.z);
      if (twiceArea < 1e-12) { result.degenerateTriangles++; invalid[t] = 1; continue; }
      result.surfaceAreaMm2 += areas[t];
      if ([a.z, b.z, c.z].every(z => Math.abs(z) <= contactToleranceMm)) result.bedContactMm2 += Math.abs(normal.z) / 2;
      if (!topology) continue;
      // Centering prevents cancellation for otherwise valid models translated far from the origin.
      a.sub(center); b.sub(center); c.sub(center);
      allPositions!.set([...a.toArray(), ...b.toArray(), ...c.toArray()], (offset + t) * 9);
      normal.divideScalar(twiceArea); normals!.set(normal.toArray(), (offset + t) * 3);
      volumes[t] = a.dot(ab.crossVectors(b, c)) / 6;
      const vertices = [a, b, c].map(v => {
        const key = [v.x, v.y, v.z].map(n => Math.round(n / weldToleranceMm)).join(',');
        if (!ids.has(key)) ids.set(key, ids.size);
        return ids.get(key)!;
      });
      if (new Set(vertices).size !== 3) { invalid[t] = 1; result.degenerateTriangles++; continue; }
      for (let i = 0; i < 3; i++) {
        const u = vertices[i], v = vertices[(i + 1) % 3];
        const key = u < v ? `${u}:${v}` : `${v}:${u}`, direction = u < v ? 1 : -1;
        const edge = edges.get(key);
        if (!edge) edges.set(key, { first: t, count: 1, direction });
        else { parents![find(t)] = find(edge.first); edge.count++; edge.direction += direction; }
      }
    }
    if (!topology) { offset += triangles; continue; }
    for (const edge of edges.values()) {
      if (edge.count === 1) boundary++;
      if (edge.count > 2) nonManifold++;
      if (edge.count === 2 && edge.direction !== 0) inconsistent++;
      if (edge.count !== 2 || edge.direction !== 0) invalid[edge.first] = 1;
    }
    const shells = new Map<number, { minZ: number; volume: number; area: number; valid: boolean; id: number }>();
    for (let t = 0; t < triangles; t++) {
      const root = find(t);
      if (!shells.has(root)) shells.set(root, { minZ: Infinity, volume: 0, area: 0, valid: true, id: totalShells++ });
      const shell = shells.get(root)!; shell.minZ = Math.min(shell.minZ, minima[t]); shell.volume += volumes[t]; shell.area += areas[t]; shell.valid &&= !invalid[t];
      componentIds![offset + t] = shell.id;
    }
    // Mixed signs can describe cavities or inconsistent shell orientation. Do not invent a solid interpretation.
    const signs = new Set([...shells.values()].filter(s => s.valid && Math.abs(s.volume) > 1e-9).map(s => Math.sign(s.volume)));
    const mixed = signs.size > 1;
    if (mixed) result.limitations.push('Mixed shell winding was found. Volume, overhang and thickness for that mesh are unavailable because cavity orientation is ambiguous.');
    if (shells.size !== 1 || mixed) allVolumeValid = false;
    for (const shell of shells.values()) {
      if (shell.minZ > contactToleranceMm) floating++;
      if (!shell.valid || Math.abs(shell.volume) <= 1e-9) allVolumeValid = false;
      else volume += Math.abs(shell.volume);
    }
    for (let t = 0; t < triangles; t++) {
      const shell = shells.get(find(t))!;
      if (!shell.valid || mixed || Math.abs(shell.volume) <= 1e-9) continue;
      oriented![offset + t] = 1; orientedArea += areas[t];
      const sign = Math.sign(shell.volume);
      for (let axis = 0; axis < 3; axis++) normals![(offset + t) * 3 + axis] *= sign;
      const nz = normals![(offset + t) * 3 + 2];
      const maxZ = Math.max(positions[t * 9 + 2], positions[t * 9 + 5], positions[t * 9 + 8]);
      if (nz <= -Math.SQRT1_2 + 1e-7 && maxZ > contactToleranceMm) overhang += areas[t];
    }
    offset += triangles;
  }
  if (topology) {
    result.shellCount = totalShells; result.floatingShells = floating; result.boundaryEdges = boundary;
    result.nonManifoldEdges = nonManifold; result.inconsistentEdges = inconsistent;
    if (allVolumeValid && !result.degenerateTriangles) result.volumeMm3 = volume;
    if (orientedArea > 0) result.overhangAreaMm2 = overhang;
    if (orientedArea < result.surfaceAreaMm2 * 0.999) result.limitations.push('Open, non-manifold, inconsistent or zero-volume shells are excluded from angle and thickness checks.');
    if (totalShells > 1) warn('shells', `${totalShells} separate edge-connected shells found. They may be intentional parts; check their connections and support in Orca.`);
    if (floating) warn('floating', `${floating} shell${floating === 1 ? ' has' : 's have'} no vertex within 0.02 mm of the plate. Supports or attachment to another part may be needed.`);
    if (boundary || nonManifold || inconsistent) warn('topology', `Mesh needs review: ${boundary} open edges, ${nonManifold} non-manifold edges and ${inconsistent} edges with inconsistent winding. No automatic repair is performed.`);
    if (overhang > 0.01) warn('overhang', `${overhang.toFixed(1)} mm² of downward-facing surface exceeds the 45° screening angle from vertical above the plate. Review supports or bridges in Orca; this is not a support prediction.`);
    if (orientedArea > 0) {
      const geometry = new BufferGeometry().setAttribute('position', new BufferAttribute(allPositions!, 3));
      // The BVH owns a detached copy. It must never reorder source triangles or their paint strings.
      const bvh = new MeshBVH(geometry, { indirect: true, verbose: false } as ConstructorParameters<typeof MeshBVH>[1]);
      const ray = new Ray(), direction = new Vector3(), hitNormal = new Vector3();
      const samples = Math.min(count, maximumThicknessSamples), epsilon = 0.0001;
      for (let sample = 0; sample < samples; sample++) {
        const t = Math.floor(sample * count / samples);
        if (!oriented![t]) continue;
        a.fromArray(allPositions!, t * 9); b.fromArray(allPositions!, t * 9 + 3); c.fromArray(allPositions!, t * 9 + 6);
        direction.fromArray(normals!, t * 3).negate(); ray.direction.copy(direction);
        ray.origin.copy(a).add(b).add(c).divideScalar(3).addScaledVector(direction, epsilon);
        const hit = bvh.raycastFirst(ray, DoubleSide, epsilon);
        if (!hit || hit.faceIndex == null || !oriented![hit.faceIndex] || componentIds![hit.faceIndex] !== componentIds![t]) continue;
        hitNormal.fromArray(normals!, hit.faceIndex * 3);
        if (direction.dot(hitNormal) <= 0.5) continue; // Do not treat a tangent/grazing hit as wall thickness.
        const thickness = hit.distance + epsilon;
        if (!Number.isFinite(thickness) || thickness <= epsilon * 2) continue;
        result.thicknessSamples++; result.minimumSampledThicknessMm = Math.min(result.minimumSampledThicknessMm ?? Infinity, thickness);
        if (reference && thickness < reference) result.thinSampleCount++;
      }
      geometry.dispose();
    }
  } else result.limitations.push(`Limited analysis available: above ${maximumTopologyTriangles.toLocaleString()} triangles only dimensions, surface area and near-plate contact are checked. Connectivity, volume, overhang and thickness are unavailable.`);
  if (result.degenerateTriangles) warn('degenerate', `${result.degenerateTriangles} zero-area or extremely small triangle${result.degenerateTriangles === 1 ? '' : 's'} found. Check mesh quality in Orca.`);
  const footprint = result.dimensionsMm[0] * result.dimensionsMm[1];
  if (lower[2] < -contactToleranceMm) warn('below-plate', 'Geometry extends below the plate. Move it back onto the plate before export.');
  if (lower[2] > contactToleranceMm) warn('off-plate', `The lowest geometry is ${lower[2].toFixed(2)} mm above the plate.`);
  if (result.bedContactMm2 < 0.01) warn('contact', 'No measurable planar bed contact found within 0.02 mm. A curved or pointed bottom may need a different orientation, brim or supports.');
  else if (footprint > 0 && result.bedContactMm2 / footprint < 0.02) warn('contact', 'Near-plate contact is less than 2% of the rectangular footprint. Review stability and adhesion; this screening threshold is not a physical guarantee.');
  if (result.thinSampleCount) warn('thin', `${result.thinSampleCount} sampled wall path${result.thinSampleCount === 1 ? ' is' : 's are'} thinner than the ${reference} mm nozzle reference. Small walls/details may not resolve; inspect Orca slicing.`);
  if (!reference) result.limitations.push('Choose a printer/nozzle to compare sampled wall paths with a nozzle diameter.');
  const [x, y, z] = result.dimensionsMm, width = Math.max(x, y);
  if (z > Math.min(x, y) * 3) { result.traits.push('Tall relative to its narrow base'); warn('slender', 'Height exceeds three times the narrow horizontal dimension. Review stability and orientation.'); }
  if (z < width * 0.1) result.traits.push('Flat');
  if (Math.max(x, y, z) < 10) result.traits.push('Small (under 10 mm)');
  if (count > 50000) result.traits.push('Dense mesh (not proof of fine printable detail)');
  result.limitations = [...new Set(result.limitations)];
  return result;
}
