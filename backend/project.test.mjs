import test from 'node:test';
import assert from 'node:assert/strict';
import { BoxGeometry, Mesh } from 'three';
import { STLExporter } from 'three/examples/jsm/exporters/STLExporter.js';
import { zipSync, unzipSync, strFromU8, strToU8 } from 'three/examples/jsm/libs/fflate.module.js';
import { importModelFile, disposeObject3D } from '../src/lib/modelImport.ts';
import { applyModelTransform } from '../src/lib/modelTransform.ts';
import { encodeProject, decodeProject, defaultProjectInputs } from '../src/lib/projectFile.ts';
import { restoreProjectSelection } from '../src/lib/orca.ts';

async function fixture() {
  const stl = new STLExporter().parse(new Mesh(new BoxGeometry(20, 10, 5)));
  const model = applyModelTransform(await importModelFile(new File([stl], 'editable.stl')), { position: [7, -3, 2], rotation: [0, 0, 90], scale: [200, 100, 100] });
  const state = {
    inputs: { ...defaultProjectInputs(), description: 'Strong functional PLA bracket', prompt: 'Keep visible face clean', orientationConfirmed: true,
      answers: { purpose: 'bracket', priority: 'strength', material: 'PLA', supports: 'allowed' }, safeDefaultsAccepted: true, selectedPresets: ['Max Strength'], aiPassType: 'Deep Pass', reviewGoal: 'Accuracy', reviewDeep: true },
    setup: { selection: { machine: 'old-printer', filament: 'old-pla', process: 'old-process', bed: 'textured_plate_temp' }, names: { machine: 'My printer', filament: 'My PLA', process: 'Standard' } },
    overrides: [{ key: 'test_infill_density', raw: '25%', value: 25, warningAcknowledged: false }],
    review: { registryVersion: 'test-1', savedAt: '2026-10-03T00:00:00.000Z', description: 'Accuracy', deep: true,
      settings: { test_infill_density: 25 }, unknownKeys: ['untouched_real_setting'], overrideErrors: [],
      rows: [{ key: 'test_infill_density', value: 20, reason: 'Mock suggestion', status: 'skipped', message: 'Manual Override protected', tier: 'core' }] }
  };
  return { model, state, bytes: await encodeProject(model, state) };
}

test('portable project round trip restores embedded model, transforms, goals, setup, overrides and historical review', async () => {
  const { model, state, bytes } = await fixture();
  const { model: reopened, manifest } = await decodeProject(bytes);
  assert.notEqual(reopened.id, model.id);
  assert.deepEqual(reopened.sourceBytes, model.sourceBytes);
  assert.deepEqual(reopened.transform, model.transform);
  assert.deepEqual(reopened.dimensionsMm, model.dimensionsMm);
  assert.deepEqual(reopened.object.matrixWorld.elements, model.object.matrixWorld.elements);
  for (const key of Object.keys(state)) assert.deepEqual(manifest[key], state[key]);
  assert.equal(manifest.kind, 'AutoSlicerProject');
  assert.equal(manifest.version, 1);
  assert.deepEqual(Object.keys(unzipSync(bytes)).sort(), ['manifest.json', 'model.stl']);
  disposeObject3D(model.object); disposeObject3D(reopened.object);
});

test('unsupported, corrupt and unsafe archives fail before replacing an existing model', async () => {
  const { model, bytes } = await fixture();
  const original = [...model.object.matrixWorld.elements];
  const files = unzipSync(bytes);
  const rewrite = edit => {
    const manifest = JSON.parse(strFromU8(files['manifest.json'])); edit(manifest);
    return zipSync({ ...files, 'manifest.json': strToU8(JSON.stringify(manifest)) });
  };
  await assert.rejects(decodeProject(rewrite(m => m.version = 99)), /unsupported/);
  await assert.rejects(decodeProject(rewrite(m => m.model.transform.scale[0] = 0)), /unsupported/);
  await assert.rejects(decodeProject(rewrite(m => m.model.fileName = '../bad.stl')), /unsupported/);
  await assert.rejects(decodeProject(rewrite(m => m.setup.appPath = 'untrusted.exe')), /unsupported/);
  await assert.rejects(decodeProject(rewrite(m => m.overrides.push(m.overrides[0]))), /duplicate/);
  await assert.rejects(decodeProject(rewrite(m => m.review.settings.real_setting = 'private')), /synthetic/);
  const changed = new Uint8Array(files['model.stl']); changed[changed.length - 1] ^= 1;
  await assert.rejects(decodeProject(zipSync({ ...files, 'model.stl': changed })), /corrupt/);
  await assert.rejects(decodeProject(zipSync({ ...files, '../extra': strToU8('unsafe') })), /unsafe/);
  await assert.rejects(decodeProject(zipSync({ ...files, 'manifest.json': new Uint8Array(1024 * 1024 + 1) })), /oversized/);
  await assert.rejects(decodeProject(new Uint8Array([1, 2, 3])), /corrupt/);
  assert.deepEqual(model.object.matrixWorld.elements, original);
  disposeObject3D(model.object);
});

test('combined description, replies and custom instructions remain saveable in a historical review', async () => {
  const { model, state } = await fixture();
  state.review.description = 'Combined print context\n'.repeat(2000);
  const reopened = await decodeProject(await encodeProject(model, state));
  assert.equal(reopened.manifest.review.description, state.review.description);
  disposeObject3D(reopened.model.object); disposeObject3D(model.object);
});

test('saved profile references match the local catalog and exclude missing, ambiguous and incompatible choices', async () => {
  const { state, model } = await fixture();
  const profile = (id, name, scope, printers = []) => ({ id, name, scope, compatiblePrinters: printers, chain: [], bedKeys: ['textured_plate_temp'], issue: null });
  const catalog = { profiles: [profile('new-printer', 'My printer', 'machine'), profile('new-pla', 'My PLA', 'filament', ['My printer']), profile('new-process', 'Standard', 'process', ['My printer'])] };
  assert.deepEqual(restoreProjectSelection(catalog, state.setup), { selection: { machine: 'new-printer', filament: 'new-pla', process: 'new-process', bed: 'textured_plate_temp' }, warnings: [] });
  catalog.profiles.push(profile('duplicate-pla', 'My PLA', 'filament', ['My printer']));
  let result = restoreProjectSelection(catalog, state.setup);
  assert.equal(result.selection.filament, ''); assert.equal(result.selection.bed, ''); assert.ok(result.warnings.length);
  catalog.profiles[2].compatiblePrinters = ['Other printer'];
  result = restoreProjectSelection(catalog, state.setup);
  assert.equal(result.selection.process, '');
  result = restoreProjectSelection({ profiles: [] }, state.setup);
  assert.deepEqual(result.selection, { machine: '', filament: '', process: '', bed: '' });
  disposeObject3D(model.object);
});
