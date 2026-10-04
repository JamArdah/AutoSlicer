import {
  Box3,
  BufferGeometry,
  Color,
  DoubleSide,
  Group,
  Material,
  Mesh,
  MeshStandardMaterial,
  Object3D,
  Vector3
} from "three";
import { parseColorModel, type ModelColors } from './modelColors.ts';
import { STLLoader } from "three/examples/jsm/loaders/STLLoader.js";
import { geometryIssue, maximumModelBytes } from './modelLimits.ts';
import { unzipSync } from 'three/examples/jsm/libs/fflate.module.js';

export type SupportedModelFormat = "stl" | "3mf";

export type ImportedModel = {
  id: string;
  fileName: string;
  fileSizeBytes: number;
  format: SupportedModelFormat;
  object: Group;
  dimensionsMm: [number, number, number];
  triangleCount: number;
  meshCount: number;
  warnings: string[];
  transform: ModelTransform;
  revision: number;
  sourceBytes: Uint8Array;
  colors?: ModelColors;
};

// Printer axes: X right, Y toward the rear, Z up. Position is relative to plate center,
// with Z measuring the bottom of the transformed model above the plate.
export type ModelTransform = {
  position: [number, number, number];
  rotation: [number, number, number];
  scale: [number, number, number];
};

export function defaultModelTransform(): ModelTransform {
  return { position: [0, 0, 0], rotation: [0, 0, 0], scale: [100, 100, 100] };
}

export const buildPlateSizeMm = 256;
export const sceneUnitsPerMm = 7.2 / buildPlateSizeMm;
export const modelFileAccept = ".stl,.3mf,model/stl,application/vnd.ms-package.3dmanufacturing-3dmodel+xml";

export const plateSurfaceSceneY = 0.052;
const defaultModelColor = new Color("#18cfc3");

export async function importModelFile(file: File): Promise<ImportedModel> {
  const format = getSupportedFormat(file.name);

  if (!format) {
    throw new Error("Choose an STL or 3MF model file.");
  }

  if (file.size === 0) {
    throw new Error("The selected model file is empty.");
  }

  if (file.size > maximumModelBytes) {
    throw new Error("This model is larger than the 64 MB import and save limit.");
  }

  const buffer = await file.arrayBuffer();
  if (format === '3mf') {
    // Inspect central-directory sizes before ThreeMFLoader can inflate a zip bomb.
    let expanded = 0, entries = 0;
    try { unzipSync(new Uint8Array(buffer), { filter: entry => {
      expanded += entry.originalSize; entries++;
      if (!Number.isFinite(expanded) || expanded > 160 * 1024 * 1024 || entries > 1000 || entry.originalSize > 128 * 1024 * 1024) throw new Error();
      return false;
    } }); } catch { throw new Error('This 3MF archive is corrupt or exceeds the safe expanded-size limit.'); }
  }
  const colored = format === '3mf' ? parseColorModel(buffer) : undefined;
  const sourceObject = colored ? colored.object : parseStl(buffer);
  const triangleCount = countTriangles(sourceObject);
  const meshCount = countMeshes(sourceObject);
  const limitIssue = geometryIssue({ object: sourceObject as Group, triangleCount });
  if (limitIssue) { disposeObject3D(sourceObject); throw new Error(limitIssue); }

  if (meshCount === 0 || triangleCount === 0) {
    disposeObject3D(sourceObject);
    throw new Error("No printable mesh geometry was found in this file.");
  }

  prepareMeshMaterials(sourceObject, format);

  const axisCorrected = new Group();
  axisCorrected.name = `${file.name}:z-up-to-y-up`;
  axisCorrected.rotation.x = -Math.PI / 2;
  axisCorrected.add(sourceObject);

  const modelRoot = new Group();
  modelRoot.name = file.name;
  modelRoot.add(axisCorrected);
  modelRoot.updateMatrixWorld(true);

  const sourceBounds = new Box3().setFromObject(modelRoot);
  const sourceSize = sourceBounds.getSize(new Vector3());

  if (!isUsableSize(sourceSize)) {
    disposeObject3D(modelRoot);
    throw new Error("The model has invalid or zero-sized geometry.");
  }

  const dimensionsMm: [number, number, number] = [sourceSize.x, sourceSize.z, sourceSize.y];
  // Build-volume warnings are evaluated in the viewer against the selected Orca profile.
  const warnings: string[] = colored?.warnings ?? [];

  modelRoot.scale.setScalar(sceneUnitsPerMm);
  modelRoot.updateMatrixWorld(true);

  const scaledBounds = new Box3().setFromObject(modelRoot);
  const scaledCenter = scaledBounds.getCenter(new Vector3());
  modelRoot.position.x -= scaledCenter.x;
  modelRoot.position.z -= scaledCenter.z;
  modelRoot.position.y += plateSurfaceSceneY - scaledBounds.min.y;
  modelRoot.updateMatrixWorld(true);

  const transformRoot = new Group();
  transformRoot.name = `${file.name}:transform`;
  transformRoot.add(modelRoot);
  transformRoot.updateMatrixWorld(true);

  return {
    id: `${file.name}:${file.size}:${file.lastModified}:${performance.now()}`,
    fileName: file.name,
    fileSizeBytes: file.size,
    format,
    object: transformRoot,
    dimensionsMm,
    triangleCount,
    meshCount,
    warnings,
    transform: defaultModelTransform(),
    revision: 0,
    sourceBytes: new Uint8Array(buffer), colors: colored?.colors
  };
}

export function disposeObject3D(object: Object3D) {
  const disposedMaterials = new Set<Material>();
  const disposedGeometries = new Set<BufferGeometry>();

  object.traverse((child) => {
    if (!(child instanceof Mesh)) {
      return;
    }

    if (!disposedGeometries.has(child.geometry)) {
      child.geometry.dispose();
      disposedGeometries.add(child.geometry);
    }

    const materials = Array.isArray(child.material) ? child.material : [child.material];
    materials.forEach((material) => {
      if (!disposedMaterials.has(material)) {
        material.dispose();
        disposedMaterials.add(material);
      }
    });
  });
}

function parseStl(buffer: ArrayBuffer) {
  const geometry = new STLLoader().parse(buffer);

  if (!geometry.getAttribute("normal")) {
    geometry.computeVertexNormals();
  }

  geometry.computeBoundingBox();

  const material = new MeshStandardMaterial({
    color: defaultModelColor,
    metalness: 0.04,
    roughness: 0.62,
    side: DoubleSide
  });
  const mesh = new Mesh(geometry, material);
  mesh.name = "Imported STL mesh";
  return mesh;
}

function prepareMeshMaterials(object: Object3D, format: SupportedModelFormat) {
  object.traverse((child) => {
    if (!(child instanceof Mesh)) {
      return;
    }

    child.castShadow = true;
    child.receiveShadow = false;

    if (!child.geometry.getAttribute("normal")) {
      child.geometry.computeVertexNormals();
    }

    if (format === "stl") {
      return;
    }

    const materials = Array.isArray(child.material) ? child.material : [child.material];

    if (materials.length === 0 || materials.some((material) => !material)) {
      child.material = new MeshStandardMaterial({
        color: defaultModelColor,
        metalness: 0.04,
        roughness: 0.62,
        side: DoubleSide
      });
      return;
    }

    materials.forEach((material) => {
      material.side = DoubleSide;
      material.needsUpdate = true;
    });
  });
}

function countTriangles(object: Object3D) {
  let count = 0;

  object.traverse((child) => {
    if (!(child instanceof Mesh)) {
      return;
    }

    const geometry = child.geometry;
    count += geometry.index ? geometry.index.count / 3 : (geometry.getAttribute("position")?.count ?? 0) / 3;
  });

  return Math.round(count);
}

function countMeshes(object: Object3D) {
  let count = 0;
  object.traverse((child) => {
    if (child instanceof Mesh) {
      count += 1;
    }
  });
  return count;
}

function getSupportedFormat(fileName: string): SupportedModelFormat | null {
  const extension = fileName.split(".").pop()?.toLowerCase();
  return extension === "stl" || extension === "3mf" ? extension : null;
}

function isUsableSize(size: Vector3) {
  return [size.x, size.y, size.z].every((value) => Number.isFinite(value)) && Math.max(size.x, size.y, size.z) > 0.0001;
}
