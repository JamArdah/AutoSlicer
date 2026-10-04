import { Camera, Quaternion, Vector3 } from "three";

const worldUp = new Vector3(0, 1, 0);
const maxElevation = Math.PI / 2 - 0.001;

// Rotate around the plate while retaining the panned offset and a level horizon.
export function rotatePlateView(camera: Camera, target: Vector3, pivot: Vector3, cameraOffset: Vector3, targetOffset: Vector3, yaw: number, pitch: number) {
  const direction = cameraOffset.clone().sub(targetOffset).normalize();
  const elevation = Math.asin(Math.max(-1, Math.min(1, direction.y)));
  const limitedPitch = Math.max(elevation - maxElevation, Math.min(elevation + maxElevation, pitch));
  const yawRotation = new Quaternion().setFromAxisAngle(worldUp, yaw);
  const right = new Vector3().crossVectors(worldUp, direction).normalize().applyQuaternion(yawRotation);
  const pitchRotation = new Quaternion().setFromAxisAngle(right, limitedPitch);

  camera.position.copy(cameraOffset).applyQuaternion(yawRotation).applyQuaternion(pitchRotation).add(pivot);
  target.copy(targetOffset).applyQuaternion(yawRotation).applyQuaternion(pitchRotation).add(pivot);
  camera.up.copy(worldUp);
  camera.lookAt(target);
  camera.updateMatrixWorld();
  return limitedPitch;
}
