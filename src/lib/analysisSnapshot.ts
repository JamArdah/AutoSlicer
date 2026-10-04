import { Mesh, Vector3 } from 'three';
import { sceneUnitsPerMm, plateSurfaceSceneY, type ImportedModel } from './modelImport.ts';
import type { AnalysisInput } from './modelAnalysis.ts';

export function analysisSnapshot(model: ImportedModel, nozzleDiameters: number[]): AnalysisInput {
  const meshes: AnalysisInput['meshes'] = [], point = new Vector3();
  model.object.updateWorldMatrix(true, true);
  model.object.traverse(child => {
    if (!(child instanceof Mesh)) return;
    const attribute = child.geometry.getAttribute('position'), index = child.geometry.index;
    const positions = new Float64Array((index?.count ?? attribute.count) * 3);
    for (let i = 0; i < positions.length / 3; i++) {
      point.fromBufferAttribute(attribute, index ? index.getX(i) : i).applyMatrix4(child.matrixWorld);
      positions.set([point.x / sceneUnitsPerMm, -point.z / sceneUnitsPerMm, (point.y - plateSurfaceSceneY) / sceneUnitsPerMm], i * 3);
    }
    meshes.push({ positions });
  });
  return { meshes, nozzleDiameters: [...nozzleDiameters] };
}
