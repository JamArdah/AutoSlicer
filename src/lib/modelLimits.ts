import { Box3, Mesh } from 'three';
import { plateSurfaceSceneY, sceneUnitsPerMm, type ImportedModel } from './modelImport.ts';
import type { BuildVolume } from './orca.ts';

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
  model.object.updateWorldMatrix(true, true);
  const bounds = new Box3().setFromObject(model.object);
  const lower = [bounds.min.x / sceneUnitsPerMm + volume.minX + volume.width / 2, -bounds.max.z / sceneUnitsPerMm + volume.minY + volume.depth / 2, (bounds.min.y - plateSurfaceSceneY) / sceneUnitsPerMm];
  const upper = [bounds.max.x / sceneUnitsPerMm + volume.minX + volume.width / 2, -bounds.min.z / sceneUnitsPerMm + volume.minY + volume.depth / 2, (bounds.max.y - plateSurfaceSceneY) / sceneUnitsPerMm];
  const minimum = [volume.minX, volume.minY, 0], maximum = [volume.minX + volume.width, volume.minY + volume.depth, volume.height];
  return lower.some((v, axis) => !Number.isFinite(v) || v < minimum[axis] - 0.001 || upper[axis] > maximum[axis] + 0.001) ? 'The model is outside the build bounds. Use Move or Scale to fit it on the selected printer.' : '';
}
