import test from 'node:test';
import assert from 'node:assert/strict';
import { Mesh, BoxGeometry } from 'three';
import { STLExporter } from 'three/examples/jsm/exporters/STLExporter.js';
import { unzipSync, strFromU8 } from 'three/examples/jsm/libs/fflate.module.js';
import { importModelFile, disposeObject3D } from '../src/lib/modelImport.ts';
import { loadRegistry } from '../src/lib/settingRegistry.ts';
import { evaluateRecommendations } from '../src/lib/settingValidation.ts';
import { requestRecommendations } from '../src/lib/aiProviders.ts';
import { generateProject } from '../src/lib/projectExport.ts';
import { validatedProjectSettings, encodeOrcaValue } from '../src/lib/registryExport.ts';
import { checkPreferences, defaultPreferences, checkFeedback, checkRecord, photoBytes } from '../src/lib/localData.ts';

// Controlled test definitions only. This is not the missing production registry.
const infill = { orca_key: 'sparse_infill_density', display_name: 'Fixture infill', category: 'Test', profile_scope: 'process', value_type: 'percent', evaluation_tier: 'core', simple_description: 'Test percent formatting', tags: [], requires_validation: true, orca_format: 'percent-string', orca_allowed_range: { min: 0, max: 100 }, common_values: [15, 50] };
const support = { ...infill, orca_key: 'enable_support', display_name: 'Fixture support', value_type: 'boolean', orca_format: 'boolean-string', common_values: [true], orca_allowed_range: null,
  depends_on: ['sparse_infill_density'], constraints: [{ key: 'sparse_infill_density', operator: 'gte', value: 25, when_value: true }] };
const metadata = { registry_version: 'fixture-only', test_only: false, known_setting_count: 2, supported_orca_versions: ['2.4.2'] };
const registry = loadRegistry(metadata, [infill, support]);
const override = { key: 'sparse_infill_density', raw: '25%', value: 25, warningAcknowledged: false };
const printer = { nozzle_diameter: ['0.4'] };

test('complete offline fixture workflow applies exact override, validates dependencies and writes Orca values without modifying profiles', async () => {
  const model = await importModelFile(new File([new STLExporter().parse(new Mesh(new BoxGeometry(20, 10, 5)))], 'workflow.stl'));
  const profiles = [{ id: 'printer', name: 'Fixture printer' }, { id: 'process', name: 'Fixture process' }, { id: 'filament', name: 'Fixture PLA', bedKeys: ['textured_plate_temp'] }];
  const setup = { printer: profiles[0], process: profiles[1], filament: profiles[2], bed: 'textured_plate_temp', volume: { width: 256, depth: 256, height: 256, minX: 0, minY: 0 },
    resolved: [{ id: 'printer', settings: printer }, { id: 'process', settings: { sparse_infill_density: '15%', enable_support: '0', untouched: ['original'] } }, { id: 'filament', settings: { filament_type: ['PLA'] } }] };
  const original = JSON.stringify(setup);
  const response = requestRecommendations('mock', { registry, description: 'Strong functional fixture', overrides: [override] });
  const bytes = await generateProject(model, { ...setup, validation: { registry, overrides: [override], recommendations: response.recommendations, deep: true, triggers: [], orcaVersion: '2.4.2' } });
  const entries = unzipSync(bytes);
  const settings = JSON.parse(strFromU8(entries['Metadata/project_settings.config']));
  assert.equal(settings.sparse_infill_density, '25%'); assert.equal(settings.enable_support, '1');
  assert.deepEqual(settings.untouched, ['original']); assert.ok(settings.filament_colour);
  assert.equal(JSON.stringify(setup), original);
  assert.ok(!Object.keys(settings).some(key => key.startsWith('test_')));
  const report = JSON.parse(strFromU8(entries['Metadata/autoslicer_base_profiles.json']));
  assert.equal(report.process.sparse_infill_density, '15%');
  assert.match(report.validationReport.rows[0].message, /protected/);
  disposeObject3D(model.object);
});
test('registry boundaries fail closed on version, unsafe exact values, incomplete relationships and synthetic export', () => {
  const base = { sparse_infill_density: '15%', enable_support: '0', untouched: [] };
  const input = { registry, overrides: [override], recommendations: [], deep: true, triggers: [], orcaVersion: '2.4.2' };
  assert.throws(() => validatedProjectSettings(base, printer, { ...input, orcaVersion: '9.9.9' }), /support/);
  assert.throws(() => validatedProjectSettings(base, printer, { ...input, overrides: [{ ...override, raw: '101%', value: 101 }] }), /hard range/);
  const incomplete = loadRegistry(metadata, [infill, { ...support, constraints: [] }]);
  const review = evaluateRecommendations(incomplete, { sparse_infill_density: 25, enable_support: false }, [], [{ key: 'enable_support', value: true, reason: 'test' }], printer, { deep: true, triggers: [] });
  assert.equal(review.rows[0].status, 'rejected'); assert.equal(review.settings.enable_support, false);
  const mismatch = evaluateRecommendations(registry, { sparse_infill_density: 15, enable_support: false }, [], [{ key: 'enable_support', value: true, reason: 'test' }], printer, { deep: true, triggers: [] });
  assert.equal(mismatch.rows[0].status, 'rejected');
  assert.throws(() => loadRegistry({ ...metadata, supported_orca_versions: [] }, [infill, support]), /versions/);
  assert.throws(() => loadRegistry(metadata, [{ ...infill, orca_format: undefined }, support]), /formatting/);
  const synthetic = loadRegistry({ registry_version: 'test', test_only: true, known_setting_count: 1 }, [{ ...infill, orca_key: 'test_infill', test_only: true }]);
  assert.throws(() => validatedProjectSettings(base, printer, { ...input, registry: synthetic }), /Synthetic/);
  assert.deepEqual(encodeOrcaValue({ ...infill, orca_format: 'single-string-list' }, 25), ['25']);
});
test('privacy, local feedback and photo boundaries preserve opt-in defaults and reject corrupt data', async () => {
  const prefs = defaultPreferences(); assert.equal(prefs.consentVersion, ''); assert.equal(prefs.photoAnalysis, false); assert.equal(prefs.shareFeedback, false); assert.equal(prefs.shareLogicErrors, false);
  assert.deepEqual(checkPreferences(prefs), prefs); assert.throws(() => checkPreferences({ ...prefs, photoAnalysis: 'yes' }), /invalid/);
  assert.equal(checkPreferences({ ...prefs, unexpectedCredential: 'not-stored' }).unexpectedCredential, undefined);
  const feedback = { result: 'bad', categories: ['Supports'], tags: ['scarring'], severity: 'moderate', timing: 'after removal', cause: 'uncertain', description: 'Marks', photoAnalysisRequested: false, photoNames: [], learningType: 'uncertain', savedAt: new Date().toISOString() };
  assert.deepEqual(checkFeedback(feedback), feedback);
  assert.throws(() => checkFeedback({ ...feedback, categories: ['invented'] }), /invalid/);
  assert.throws(() => checkRecord({ id: '../outside', kind: 'history', name: 'bad', date: feedback.savedAt, details: {} }), /malformed/);
  await assert.rejects(photoBytes(new File(['<svg/>'], 'unsafe.svg')), /PNG/);
});
