import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { loadRegistry, unknownSettings } from '../src/lib/settingRegistry.ts';
import { parseManualValue, validateSetting, evaluateRecommendations } from '../src/lib/settingValidation.ts';
import { requestRecommendations } from '../src/lib/aiProviders.ts';

const json = path => JSON.parse(readFileSync(new URL(path, import.meta.url), 'utf8'));
const meta = json('../data/setting-registry/registry.meta.json');
const entries = json('../data/setting-registry/settings.sample.json');
const registry = loadRegistry(meta, entries);
const printer = { nozzle_diameter: ['0.4'] };

test('supplied schema rejects malformed registries and tiers come from data', () => {
  const mutated = structuredClone(entries);
  mutated[0].evaluation_tier = 'advanced';
  assert.equal(loadRegistry(meta, mutated).byKey.get(mutated[0].orca_key).evaluation_tier, 'advanced');
  mutated[0].evaluation_tier = 'invented';
  assert.throws(() => loadRegistry(meta, mutated), /Invalid registry entry/);
  assert.throws(() => loadRegistry({ ...meta, known_setting_count: 6 }, entries), /count/);
  assert.throws(() => loadRegistry(meta, [entries[0], entries[0], ...entries.slice(2)]), /duplicate/);
  const wrong = structuredClone(entries); wrong[0].orca_key = '__proto__';
  assert.throws(() => loadRegistry(meta, wrong));
  const realKey = structuredClone(entries); realKey[0].orca_key = 'layer_height';
  assert.throws(() => loadRegistry(meta, realKey), /synthetic/);
  const reversed = structuredClone(entries); reversed[0].safe_range.min = 9;
  assert.throws(() => loadRegistry(meta, reversed), /Reversed/);
});

test('exact overrides validate numbers, percent, booleans, hard/printer limits and risky values', () => {
  const layer = registry.entries[0], infill = registry.entries[1], support = registry.entries[2], brim = registry.entries[4];
  assert.equal(parseManualValue(infill, '25%'), 25);
  assert.equal(parseManualValue(support, 'Disabled'), false);
  for (const raw of ['', '25 garbage', 'NaN', 'Infinity', '0x20']) assert.throws(() => parseManualValue(infill, raw));
  assert.equal(validateSetting(infill, 101, printer).valid, false);
  assert.equal(validateSetting(layer, 0.35, printer).valid, false);
  assert.equal(validateSetting(layer, 0.2, {}).valid, false);
  assert.equal(validateSetting(layer, 0.2, printer).valid, true);
  const risky = validateSetting(brim, 25, printer);
  assert.equal(risky.valid, true); assert.ok(risky.warnings.length);
  assert.equal(validateSetting(brim, 51, printer).valid, false);
  assert.equal(validateSetting({ ...brim, validation_rules: ['unknown_rule'] }, 5, printer).valid, false);
  assert.equal(validateSetting(infill, '25%', printer).valid, false, 'provider must return typed values');
});

test('validator protects exact values, preserves unknowns and rejects conflicting/malformed provider output', () => {
  const base = { test_sparse_infill_density: 15, test_ironing_enabled: true, unknown_orca_setting: ['unchanged'], unrelated: { original: true } };
  const original = JSON.stringify(base);
  const override = { key: 'test_sparse_infill_density', value: 25, raw: '25%', warningAcknowledged: false };
  const suggestions = [{ key: override.key, value: 60, reason: 'Try to change a locked value' },
    { key: 'test_enable_support', value: true, reason: 'Known boolean' },
    { key: 'unknown_orca_setting', value: 'bad', reason: 'Unknown key' },
    { key: 'test_ironing_enabled', value: false, reason: 'Conditional' },
    { key: 'test_brim_width', value: 25, reason: 'Risky but possible' },
    { key: 'test_layer_height', value: 0.8, reason: 'Outside printer limits' }, null];
  const review = evaluateRecommendations(registry, base, [override], suggestions, printer, { deep: false, triggers: [] });
  assert.equal(review.settings[override.key], 25);
  assert.equal(review.settings.test_enable_support, true);
  assert.equal(review.settings.test_ironing_enabled, true);
  assert.deepEqual(review.settings.unknown_orca_setting, ['unchanged']);
  assert.equal(review.rows[0].status, 'skipped'); assert.match(review.rows[0].message, /protected/);
  assert.equal(review.rows[1].status, 'accepted'); assert.equal(review.rows[2].status, 'skipped');
  assert.equal(review.rows[3].status, 'skipped'); assert.equal(review.rows[5].status, 'rejected'); assert.equal(review.rows[6].status, 'rejected');
  assert.equal(JSON.stringify(base), original);
  assert.deepEqual(unknownSettings(registry, base), ['unknown_orca_setting', 'unrelated']);
  const deep = evaluateRecommendations(registry, base, [], suggestions.slice(3,5), printer, { deep: true, triggers: [] });
  assert.equal(deep.rows[0].status, 'accepted'); assert.equal(deep.rows[1].status, 'skipped', 'risky AI changes are held for explicit manual review');
  const dup = evaluateRecommendations(registry, base, [], [suggestions[1], suggestions[1]], printer, { deep: true, triggers: [] });
  assert.ok(dup.rows.every(row => row.status === 'rejected'));
  assert.throws(() => evaluateRecommendations(registry, base, [], {}, printer, { deep: true, triggers: [] }), /array/);
});

test('corrupt, risky-unacknowledged or now-invalid overrides block all application; mock providers stay offline', () => {
  const base = { unknown: ['retain'], test_sparse_infill_density: 15 };
  const recs = requestRecommendations('mock', { registry, overrides: [], description: 'Strong functional part' });
  assert.equal(recs.provider, 'MockProvider'); assert.equal(recs.mode, 'offline-rule-based');
  assert.equal(recs.recommendations.length, 5);
  for (const provider of ['managed-cloud', 'bring-your-own-key', 'future-local']) assert.throws(() => requestRecommendations(provider, {}), /placeholder/);
  for (const override of [
    { key: 'test_sparse_infill_density', value: 25, raw: '60%', warningAcknowledged: false },
    { key: 'test_brim_width', value: 25, raw: '25', warningAcknowledged: false },
    { key: 'test_layer_height', value: 0.3, raw: '0.3', warningAcknowledged: false }
  ]) {
    const review = evaluateRecommendations(registry, base, [override], recs.recommendations, { nozzle_diameter: ['0.2'] }, { deep: true, triggers: [] });
    assert.ok(review.overrideErrors.length); assert.deepEqual(review.settings, base);
    assert.equal(review.rows.filter(row => row.status === 'accepted').length, 0);
  }
  const acknowledged = evaluateRecommendations(registry, base, [{ key: 'test_brim_width', value: 25, raw: '25', warningAcknowledged: true }], recs.recommendations, printer, { deep: true, triggers: [] });
  assert.equal(acknowledged.settings.test_brim_width, 25);
  assert.equal(acknowledged.overrideErrors.length, 0);
});
