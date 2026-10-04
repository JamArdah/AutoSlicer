import test from 'node:test';
import assert from 'node:assert/strict';
import { PerspectiveCamera, Vector3 } from 'three';
import { rotatePlateView } from '../src/lib/viewerOrbit.ts';

test('plate orbit keeps a level horizon across diagonal drags, panning, zoom and pole limits', () => {
  const camera = new PerspectiveCamera(36, 1.5, 0.1, 600);
  const pivot = new Vector3(0, 0.034, 0);
  const target = pivot.clone().add(new Vector3(1.7, 0.8, -0.6));
  camera.position.copy(target).add(new Vector3(0, 8, 8));
  const right = new Vector3();
  for (let i = 0; i < 120; i++) {
    const cameraOffset = camera.position.clone().sub(pivot);
    const targetOffset = target.clone().sub(pivot);
    const distance = camera.position.distanceTo(target);
    const plateRadius = cameraOffset.length();
    const targetRadius = targetOffset.length();
    rotatePlateView(camera, target, pivot, cameraOffset, targetOffset, 0.37, [0.21, -0.33, 10, -10][i % 4]);
    right.set(1, 0, 0).applyQuaternion(camera.quaternion);
    assert.ok(Math.abs(right.y) < 1e-9, 'screen horizontal must stay parallel to the plate');
    assert.deepEqual(camera.up.toArray(), [0, 1, 0]);
    assert.ok(Math.abs(camera.position.distanceTo(target) - distance) < 1e-9);
    assert.ok(Math.abs(camera.position.distanceTo(pivot) - plateRadius) < 1e-9);
    assert.ok(Math.abs(target.distanceTo(pivot) - targetRadius) < 1e-9);
    assert.ok(Math.abs(camera.position.clone().sub(target).normalize().y) < 1);
    if (i % 5 === 0) {
      const pan = right.clone().multiplyScalar(0.1);
      camera.position.add(pan); target.add(pan);
      camera.position.sub(target).multiplyScalar(0.98).add(target);
    }
  }
  // Reversing at a pole must respond immediately rather than accumulating overshoot.
  const offset = camera.position.clone().sub(pivot), targetOffset = target.clone().sub(pivot);
  const clamped = rotatePlateView(camera, target, pivot, offset, targetOffset, 0, 100);
  const bottom = camera.position.clone();
  rotatePlateView(camera, target, pivot, offset, targetOffset, 0, clamped - 0.1);
  assert.ok(camera.position.distanceTo(bottom) > 0.1);
});
