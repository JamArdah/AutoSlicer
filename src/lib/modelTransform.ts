import { Box3, Euler, Quaternion, Vector3 } from 'three';
import { plateSurfaceSceneY, sceneUnitsPerMm, type ImportedModel, type ModelTransform } from './modelImport.ts';

export function transformFromHandle(base: ModelTransform, mode: string, startPosition: Vector3, position: Vector3, rotation: Quaternion, scale: Vector3, uniform: boolean): ModelTransform {
  const next: ModelTransform = { position: [...base.position], rotation: [...base.rotation], scale: [...base.scale] };
  if (mode === 'translate') next.position = base.position.map((v, i) => v + (position.getComponent(i) - startPosition.getComponent(i)) / sceneUnitsPerMm) as ModelTransform['position'];
  if (mode === 'rotate') { const euler = new Euler().setFromQuaternion(rotation, 'XYZ'); next.rotation = [euler.x, euler.y, euler.z].map(v => v * 180 / Math.PI) as ModelTransform['rotation']; }
  if (mode === 'scale') {
    const factors = scale.toArray().map((v, i) => v * 100 / base.scale[i]);
    const ratio = factors.reduce((a, b) => Math.abs(b - 1) > Math.abs(a - 1) ? b : a, 1);
    next.scale = base.scale.map((v, i) => v * (uniform ? ratio : factors[i])) as ModelTransform['scale'];
  }
  return next;
}

export function applyModelTransform(model: ImportedModel, transform: ModelTransform): ImportedModel {
  if (![...transform.position, ...transform.rotation, ...transform.scale].every(Number.isFinite)) {
    throw new Error('Enter a finite number for every transform value.');
  }
  if (transform.scale.some(value => value < 0.01 || value > 10000)) {
    throw new Error('Scale must be between 0.01% and 10,000% on each axis.');
  }
  if (transform.position.some(value => Math.abs(value) > 10000) || transform.rotation.some(value => Math.abs(value) > 3600)) {
    throw new Error('Position must be within ±10,000 mm and rotation within ±3,600°.');
  }
  const object = model.object;
  object.position.set(0, 0, 0);
  const axisConversion = new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), -Math.PI / 2);
  const radians = transform.rotation.map(value => value * Math.PI / 180);
  const rotation = new Quaternion().setFromEuler(new Euler(radians[0], radians[1], radians[2], 'XYZ'));
  object.quaternion.copy(axisConversion).multiply(rotation).multiply(axisConversion.clone().invert());
  object.scale.set(transform.scale[0] / 100, transform.scale[2] / 100, transform.scale[1] / 100);
  object.updateMatrixWorld(true);
  const bounds = new Box3().setFromObject(object);
  const center = bounds.getCenter(new Vector3());
  const size = bounds.getSize(new Vector3()).divideScalar(sceneUnitsPerMm);
  object.position.set(-center.x + transform.position[0] * sceneUnitsPerMm,
    plateSurfaceSceneY - bounds.min.y + transform.position[2] * sceneUnitsPerMm,
    -center.z - transform.position[1] * sceneUnitsPerMm);
  object.updateMatrixWorld(true);
  return { ...model, dimensionsMm: [size.x, size.z, size.y],
    transform: { position: [...transform.position], rotation: [...transform.rotation], scale: [...transform.scale] },
    revision: model.revision + 1 };
}
