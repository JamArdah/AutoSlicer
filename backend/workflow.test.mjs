import test from 'node:test';
import assert from 'node:assert/strict';
import { Euler, Quaternion, Vector3, Mesh, BoxGeometry } from 'three';
import { STLExporter } from 'three/examples/jsm/exporters/STLExporter.js';
import { defaultProjectInputs } from '../src/lib/projectFile.ts';
import { missingRequirements, canonicalGoal, recommendationDescription, reviewInputStamp } from '../src/lib/workflow.ts';
import { compatibilityResult } from '../src/lib/profileCompatibility.ts';
import { currentOrcaSelection, printerExportIssue, profilesForPrinter } from '../src/lib/orca.ts';
import { importModelFile, sceneUnitsPerMm, defaultModelTransform } from '../src/lib/modelImport.ts';
import { transformFromHandle, applyModelTransform } from '../src/lib/modelTransform.ts';
import { placementIssue, geometryIssue, maximumModelBytes } from '../src/lib/modelLimits.ts';
import { zipSync, strToU8 } from 'three/examples/jsm/libs/fflate.module.js';

test('explicit replies and selected material complete the intake without keyword dead ends; drafts do not stale a review', () => {
  const inputs = { ...defaultProjectInputs(), description: 'A figurine' };
  assert.deepEqual(missingRequirements(inputs), ['priority', 'material', 'supports']);
  inputs.answers = { purpose: 'A statue', priority: 'Resolution', material: 'HIPS', supports: 'Never' };
  assert.deepEqual(missingRequirements(inputs), []);
  inputs.answers = { priority: 'Resolution', supports: 'Never' };
  assert.deepEqual(missingRequirements(inputs, 'PLA'), []);
  assert.match(recommendationDescription(inputs, 'PLA'), /supports: Never/);
  assert.match(recommendationDescription({ ...inputs, safeDefaultsAccepted: true }, 'PLA'), /Defaults agreed/);
  assert.equal(canonicalGoal('Clean Surface'), 'Best Surface Finish');
  assert.deepEqual(reviewInputStamp(inputs), reviewInputStamp({ ...inputs, prompt: 'Unsubmitted draft' }));
  assert.notDeepEqual(reviewInputStamp(inputs), reviewInputStamp({ ...inputs, description: 'Changed requirements' }));
});

test('3MF import rejects excessive declared expansion before inflating or parsing geometry', async () => {
  const archive = zipSync({ '3D/model.model': strToU8('<model/>') });
  const view = new DataView(archive.buffer, archive.byteOffset, archive.byteLength);
  let directory = -1;
  for (let i = 0; i < archive.length - 46; i++) if (view.getUint32(i, true) === 0x02014b50) { directory = i; break; }
  assert.ok(directory >= 0);
  view.setUint32(directory + 24, 129 * 1024 * 1024, true);
  await assert.rejects(importModelFile(new File([archive], 'oversized-expansion.3mf')), /safe expanded-size limit/);
});

test('compatibility expressions are evaluated without code execution and unsupported syntax fails closed', () => {
  const settings = { printer_model: 'Test', nozzle_diameter: ['0.4'], printer_notes: 'PRINTER_VENDOR_BBL' };
  assert.equal(compatibilityResult('printer_model=="Test" and nozzle_diameter[0] >= 0.4', settings), true);
  assert.equal(compatibilityResult('(printer_model=="Other" or nozzle_diameter[0]==0.6)', settings), false);
  assert.equal(compatibilityResult('not (printer_model=="Other")', settings), true);
  assert.equal(compatibilityResult('printer_notes=~".*VENDOR_BBL.*"', settings), true);
  assert.equal(compatibilityResult('printer_notes=~/.*VENDOR_BBL.*/ and nozzle_diameter[0]==0.4', settings), true);
  assert.equal(compatibilityResult('printer_notes=~/.*COREONE[^_a-zA-Z0-9].*/', settings), false);
  assert.equal(compatibilityResult('printer_notes=~/.*COREONE[^_a-zA-Z0-9].*/', { ...settings, printer_notes: 'PRINTER_MODEL_COREONE END' }), true);
  assert.equal(compatibilityResult('printer_notes=~"(a+)+"', settings), null);
  assert.equal(compatibilityResult('printer_notes=~"a*"', settings), null);
  assert.equal(compatibilityResult('unknown_setting==1', settings), null);
  assert.equal(compatibilityResult('printer_notes!~/.*BBL.*/', { ...settings, printer_notes: null }), null);
  assert.equal(compatibilityResult('nozzle_diameter[5]==0.4', settings), null);
  assert.equal(compatibilityResult('fetch("https://example.com")', settings), null);
  const printer = { name: 'Test', chain: [], nozzleDiameters: ['0.4'], compatibilitySettings: settings };
  const catalog = { profiles: [{ id: 'good', name: 'Good', scope: 'process', compatiblePrinters: [], compatibilityCondition: 'printer_model=="Test"' }, { id: 'bad', scope: 'process', compatiblePrinters: [], compatibilityCondition: 'printer_model=="Other"' }, { id: 'unknown', scope: 'process', compatiblePrinters: [], compatibilityCondition: 'unsupported()' }] };
  assert.deepEqual(profilesForPrinter(catalog, 'process', printer).map(p => p.id), ['good']);
  assert.equal(printerExportIssue(printer), '');
  assert.equal(printerExportIssue({ ...printer, nozzleDiameters: ['0.4', '0.4', '0.4', '0.4'] }), '');
});

test('Orca current selections restore only unambiguous compatible presets and valid bed', () => {
  const catalog = { current: { machine: 'My printer', filament: 'PLA', process: 'Normal', curr_bed_type: '4' }, profiles: [
    { id: 'm', name: 'My printer', source: 'user', scope: 'machine', chain: ['Base'], compatiblePrinters: [] },
    { id: 'f', name: 'PLA', source: 'user', scope: 'filament', compatiblePrinters: ['Base'], bedKeys: ['textured_plate_temp'] },
    { id: 'p', name: 'Normal', source: 'user', scope: 'process', compatiblePrinters: ['Base'] },
    { id: 'wrong', name: 'Normal', source: 'user', scope: 'process', compatiblePrinters: ['Other'] }
  ] };
  assert.deepEqual(currentOrcaSelection(catalog), { machine: 'm', filament: 'f', process: 'p', bed: 'textured_plate_temp' });
  catalog.profiles.push({ ...catalog.profiles[2], id: 'ambiguous' });
  assert.equal(currentOrcaSelection(catalog).process, '');
});

test('handles preserve printer axes and uniform scaling; import and export share geometry/bounds limits', async () => {
  const base = defaultModelTransform(), start = new Vector3();
  const move = transformFromHandle(base, 'translate', start, new Vector3(10, 20, 30).multiplyScalar(sceneUnitsPerMm), new Quaternion(), new Vector3(1, 1, 1), true);
  assert.deepEqual(move.position, [10, 20, 30]);
  const scale = transformFromHandle(base, 'scale', start, start, new Quaternion(), new Vector3(2, 1, 1), true);
  assert.deepEqual(scale.scale, [200, 200, 200]);
  const independent = transformFromHandle(base, 'scale', start, start, new Quaternion(), new Vector3(2, 1, 1), false);
  assert.deepEqual(independent.scale, [200, 100, 100]);
  const rotated = transformFromHandle(base, 'rotate', start, start, new Quaternion().setFromEuler(new Euler(0, 0, Math.PI / 2)), new Vector3(1, 1, 1), true);
  assert.ok(Math.abs(rotated.rotation[2] - 90) < 1e-10);
  const stl = new STLExporter().parse(new Mesh(new BoxGeometry(20, 10, 5)));
  const model = await importModelFile(new File([stl], 'workflow.stl'));
  const volume = { width: 100, depth: 100, height: 100, minX: 0, minY: 0 };
  assert.equal(placementIssue(model, volume), '');
  assert.match(placementIssue(applyModelTransform(model, { ...base, position: [100, 0, 0] }), volume), /outside/);
  assert.match(geometryIssue({ ...model, triangleCount: 500001 }), /500,000/);
  await assert.rejects(importModelFile({ name: 'too-large.stl', size: maximumModelBytes + 1 }), /64 MB/);
});
