import { Box3, Mesh, Vector3 } from 'three';
import { plateSurfaceSceneY, sceneUnitsPerMm, type ImportedModel } from './modelImport.ts';
import type { BuildVolume } from './orca.ts';
import { platePolygons, polygonIsConvex, pointInPolygon, triangleInsidePlate, triangleTouchesExclusion, type Point2 } from './plateGeometry.ts';

export const maximumModelBytes = 64 * 1024 * 1024;
export const maximumTriangles = 500000;
export const maximumVertices = 1500000;
export function geometryIssue(model: Pick<ImportedModel, 'object' | 'triangleCount'>) {
  if (model.triangleCount > maximumTriangles) return 'This model exceeds 500,000 triangles. Simplify it before importing.';
  let vertices = 0; let invalid = false;
  model.object.traverse(child => { if (child instanceof Mesh) { const positions = child.geometry.getAttribute('position'); vertices += positions?.count ?? 0; invalid ||= !positions || positions.itemSize !== 3 || (child.geometry.index?.count ?? positions?.count ?? 0) % 3 !== 0; } });
  if (invalid) return 'The model has invalid triangle geometry.';
  if (vertices > maximumVertices) return 'This model exceeds 1.5 million vertices. Simplify it before importing.';
  return '';
}
export function placementIssue(model: ImportedModel, volume: BuildVolume) {
  let plate;
  try { plate = platePolygons(volume); } catch (error) { return error instanceof Error ? error.message : 'The plate outline is invalid.'; }
  model.object.updateWorldMatrix(true, true);
  const bounds = new Box3().setFromObject(model.object, true);
  const lower = [bounds.min.x / sceneUnitsPerMm + volume.minX + volume.width / 2, -bounds.max.z / sceneUnitsPerMm + volume.minY + volume.depth / 2, (bounds.min.y - plateSurfaceSceneY) / sceneUnitsPerMm];
  const upper = [bounds.max.x / sceneUnitsPerMm + volume.minX + volume.width / 2, -bounds.min.z / sceneUnitsPerMm + volume.minY + volume.depth / 2, (bounds.max.y - plateSurfaceSceneY) / sceneUnitsPerMm];
  const minimum = [volume.minX, volume.minY, 0], maximum = [volume.minX + volume.width, volume.minY + volume.depth, volume.height];
  if ([...lower, ...upper].some(v => !Number.isFinite(v))) return 'The model has invalid coordinates.';
  if (lower.some((v, axis) => !Number.isFinite(v) || v < minimum[axis] - 0.001 || upper[axis] > maximum[axis] + 0.001)) return 'The model is outside the build bounds. Use Move or Scale to fit it on the selected printer.';
  const rectangular = plate.polygon.length === 4 && plate.polygon.every(([x,y]) => (x === volume.minX || x === volume.minX + volume.width) && (y === volume.minY || y === volume.minY + volume.depth));
  const exclusions = plate.exclusions.filter(polygon => ![0,1].some(axis => Math.min(...polygon.map(p => p[axis])) > upper[axis] + .001 || Math.max(...polygon.map(p => p[axis])) < lower[axis] - .001));
  if (rectangular && !exclusions.length) return '';
  const convex = polygonIsConvex(plate.polygon), point = new Vector3();
  let issue = '';
  model.object.traverse(child => {
    if (issue || !(child instanceof Mesh)) return;
    const attribute = child.geometry.getAttribute('position'), index = child.geometry.index;
    const points: Point2[] = [];
    for (let i = 0; i < attribute.count; i++) {
      point.fromBufferAttribute(attribute, i).applyMatrix4(child.matrixWorld);
      const p: Point2 = [point.x / sceneUnitsPerMm + volume.minX + volume.width / 2, -point.z / sceneUnitsPerMm + volume.minY + volume.depth / 2];
      if (pointInPolygon(p, plate.polygon) < 0) { issue = 'The model extends outside the actual plate outline. Use Move or Scale to fit it.'; return; }
      points.push(p);
    }
    if (convex && !exclusions.length) return;
    for (let i = 0; i < (index?.count ?? attribute.count); i += 3) {
      const triangle = [0, 1, 2].map(n => points[index ? index.getX(i + n) : i + n]);
      if (triangle.some(p => !p)) { issue = 'The model has invalid triangle indices.'; return; }
      if (!convex && !triangleInsidePlate(triangle, plate.polygon, false)) { issue = 'The model crosses outside the actual plate outline. Move it clear of the concave plate edge.'; return; }
      if (exclusions.some(polygon => triangleTouchesExclusion(triangle, polygon))) { issue = 'The model overlaps or touches a plate exclusion area. Move it clear before export.'; return; }
    }
  });
  return issue;
}
