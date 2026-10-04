import test from 'node:test';
import assert from 'node:assert/strict';
import { BoxGeometry, Mesh } from 'three';
import { STLExporter } from 'three/examples/jsm/exporters/STLExporter.js';
import { zipSync, unzipSync, strToU8, strFromU8 } from 'three/examples/jsm/libs/fflate.module.js';
import { importModelFile, sceneUnitsPerMm, defaultModelTransform } from '../src/lib/modelImport.ts';
import { applyModelTransform } from '../src/lib/modelTransform.ts';
import { projectEntries, projectSettings, generateProject } from '../src/lib/projectExport.ts';

function setup() {
  const profile = (id, name, scope) => ({ id, name, scope, bedKeys: ['textured_plate_temp'] });
  return { printer: profile('printer', 'Test printer', 'machine'), filament: profile('filament', 'Test PLA', 'filament'),
    process: profile('process', 'Test standard', 'process'), bed: 'textured_plate_temp',
    volume: { width: 180, depth: 180, height: 180, minX: -10, minY: -20, polygon: [[-10,-20],[170,-20],[170,160],[-10,160]] },
    resolved: [{ id: 'printer', settings: { name: 'Test printer', nozzle_diameter: ['0.4'], printable_area: ['-10x-20','170x-20','170x160','-10x160'], unknown_machine: ['original'], collision: 'machine' } },
      { id: 'process', settings: { name: 'Test standard', layer_height: '0.2', inherits: 'Test parent', unknown_process: { preserved: true }, collision: 'process' } },
      { id: 'filament', settings: { name: 'Test PLA', filament_id: 'test-only', filament_type: ['PLA'], textured_plate_temp: ['55'], unknown_filament: ['a','b'] } }] };
}

test('STL import → transformed 3MF preserves millimeters, placement, identities and unknown base values', async () => {
  const stl = new STLExporter().parse(new Mesh(new BoxGeometry(20, 10, 5)));
  const model = await importModelFile(new File([stl], 'Box & <test>.stl'));
  const selected = setup();
  const originals = JSON.stringify(selected.resolved);
  model.object.position.x += 7 * sceneUnitsPerMm;
  model.object.position.z -= 3 * sceneUnitsPerMm;
  const entries = projectEntries(model, selected);
  const archive = unzipSync(zipSync(Object.fromEntries(Object.entries(entries).map(([path, value]) => [path, strToU8(value)]))));
  assert.equal(Object.keys(archive).length, 6);
  const xml = strFromU8(archive['3D/3dmodel.model']);
  const vertices = [...xml.matchAll(/<vertex x="([^"]+)" y="([^"]+)" z="([^"]+)"\/>/g)].map(match => match.slice(1).map(Number));
  const bounds = [0, 1, 2].map(axis => [Math.min(...vertices.map(point => point[axis])), Math.max(...vertices.map(point => point[axis]))]);
  assert.deepEqual(bounds, [[77, 97], [68, 78], [0, 5]]);
  assert.equal(vertices.length, 8, 'adjacent STL facets share their cube corners in 3MF');
  assert.equal([...xml.matchAll(/<triangle /g)].length, 12);
  assert.match(xml, /Box &amp; &lt;test&gt;/);
  assert.match(xml, /item objectid="2" transform="1 0 0 0 1 0 0 0 1 0 0 0"/);
  const settings = JSON.parse(strFromU8(archive['Metadata/project_settings.config']));
  assert.equal(settings.printer_settings_id, 'Test printer');
  assert.equal(settings.print_settings_id, 'Test standard');
  assert.deepEqual(settings.filament_settings_id, ['Test PLA']);
  assert.equal(settings.curr_bed_type, 'Textured PEI Plate');
  assert.deepEqual(settings.unknown_filament, ['a','b']);
  assert.deepEqual(settings.unknown_process, { preserved: true });
  assert.deepEqual(settings.unknown_machine, ['original']);
  assert.equal(settings.layer_height, '0.2');
  assert.equal(settings.inherits, undefined);
  assert.equal(JSON.parse(strFromU8(archive['Metadata/autoslicer_base_profiles.json'])).printer.collision, 'machine');
  assert.equal(JSON.stringify(selected.resolved), originals);
  assert.ok((await generateProject(model, selected)).length > 0);
  model.object.position.x += 180 * sceneUnitsPerMm;
  assert.throws(() => projectEntries(model, selected), /outside/);
  model.object.position.x = NaN;
  assert.throws(() => projectEntries(model, selected), /invalid coordinates/);
});

test('incomplete and invalid-bed selections block export; valid multiple nozzles retain their printer array', () => {
  const selected = setup();
  selected.bed = 'fake_bed';
  assert.throws(() => projectSettings(selected), /bed surface/);
  selected.bed = 'textured_plate_temp';
  selected.resolved = [];
  assert.throws(() => projectSettings(selected), /not loaded/);
  selected.resolved = setup().resolved;
  selected.resolved[0].settings.nozzle_diameter = ['0.4', '0.4'];
  selected.resolved[0].projectDefaults = {extruder_type:['Direct Drive','Direct Drive'],nozzle_volume_type:['Standard','Standard'],nozzle_flush_dataset:['0','0']};
  assert.deepEqual(projectSettings(selected).settings.nozzle_diameter, ['0.4','0.4']);
  selected.resolved[0].settings.nozzle_diameter = ['0.4','NaN'];
  assert.throws(() => projectSettings(selected), /invalid nozzle/);
});

test('empty single-nozzle extruder height uses Orca project default without changing base profiles or unknown values', async () => {
  const selected = setup();
  selected.resolved[0].settings.extruder_printable_height = [];
  selected.resolved[0].settings.unknown_empty_vector = [];
  const before = JSON.stringify(selected.resolved);
  const stl = new STLExporter().parse(new Mesh(new BoxGeometry(20, 10, 5)));
  const model = await importModelFile(new File([stl], 'height-regression.stl'));
  const entries = projectEntries(model, selected);
  const settings = JSON.parse(entries['Metadata/project_settings.config']);
  const sidecar = JSON.parse(entries['Metadata/autoslicer_base_profiles.json']);
  assert.deepEqual(settings.extruder_printable_height, ['0']);
  assert.deepEqual(settings.unknown_empty_vector, []);
  assert.deepEqual(sidecar.printer.extruder_printable_height, []);
  assert.ok(sidecar.compatibilityAdjustments.some(text => text.includes('extruder_printable_height')));
  assert.equal(JSON.stringify(selected.resolved), before);
  selected.resolved[0].settings.extruder_printable_height = ['180'];
  assert.deepEqual(projectSettings(selected).settings.extruder_printable_height, ['180']);
  assert.ok(projectSettings(selected).compatibilityAdjustments.every(text => !text.includes('extruder_printable_height')));
  delete selected.resolved[0].settings.extruder_printable_height;
  assert.deepEqual(projectSettings(selected).settings.extruder_printable_height, ['0']);
});

test('Orca GUI-required filament color is present, follows valid profile colors, and leaves source profiles untouched', () => {
  const selected = setup();
  const before = JSON.stringify(selected.resolved);
  assert.deepEqual(projectSettings(selected).settings.filament_colour, ['#15D4CA']);
  assert.equal(JSON.stringify(selected.resolved), before);
  selected.resolved[2].settings.default_filament_colour = ['#123456'];
  assert.deepEqual(projectSettings(selected).settings.filament_colour, ['#123456']);
  selected.resolved[2].settings.filament_colour = ['#ABCDEF'];
  assert.deepEqual(projectSettings(selected).settings.filament_colour, ['#ABCDEF']);
  selected.resolved[2].settings.filament_colour = [];
  assert.deepEqual(projectSettings(selected).settings.filament_colour, ['#123456']);
  assert.deepEqual(selected.resolved[2].settings.filament_colour, []);
  selected.resolved[2].settings.filament_colour = 'red';
  assert.throws(() => projectSettings(selected), /preview color/);
  selected.resolved[2].settings.filament_colour = ['#123456', '#ABCDEF'];
  assert.throws(() => projectSettings(selected), /preview color/);
});

test('numeric transforms preserve printer axes and export dimensions, reject invalid input, and reset without drift', async () => {
  const stl = new STLExporter().parse(new Mesh(new BoxGeometry(20, 10, 5)));
  let model = await importModelFile(new File([stl], 'transform.stl'));
  model = applyModelTransform(model, { position: [7, 3, 2], rotation: [0, 0, 90], scale: [200, 100, 100] });
  const xml = projectEntries(model, setup())['3D/3dmodel.model'];
  const vertices = [...xml.matchAll(/<vertex x="([^"]+)" y="([^"]+)" z="([^"]+)"\/>/g)].map(match => match.slice(1).map(Number));
  const bounds = [0, 1, 2].map(axis => [Math.min(...vertices.map(point => point[axis])), Math.max(...vertices.map(point => point[axis]))]);
  assert.deepEqual(bounds, [[82, 92], [53, 93], [2, 7]]);
  model.dimensionsMm.forEach((value, index) => assert.ok(Math.abs(value - [10, 40, 5][index]) < 1e-6));
  const before = model.object.matrixWorld.clone();
  assert.throws(() => applyModelTransform(model, { ...model.transform, scale: [0, 100, 100] }), /Scale must/);
  assert.throws(() => applyModelTransform(model, { ...model.transform, position: [NaN, 0, 0] }), /finite/);
  assert.ok(model.object.matrixWorld.equals(before), 'invalid edits do not mutate the model');
  for (let i = 0; i < 10; i++) model = applyModelTransform(model, defaultModelTransform());
  model.dimensionsMm.forEach((value, index) => assert.ok(Math.abs(value - [20, 10, 5][index]) < 1e-6));
  model = applyModelTransform(model, { ...defaultModelTransform(), rotation: [0, 90, 0] });
  model.dimensionsMm.forEach((value, index) => assert.ok(Math.abs(value - [5, 10, 20][index]) < 1e-6));
  assert.equal(model.transform.position[2], 0, 'basic axis lay-flat keeps the model grounded');
  model = applyModelTransform(model, { ...model.transform, position: [0, 0, -1] });
  assert.throws(() => projectEntries(model, setup()), /outside/);
});
