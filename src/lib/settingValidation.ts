import type { RegistryEntry, SettingRegistry, SettingValue } from './settingRegistry.ts';
import { unknownSettings } from './settingRegistry.ts';

export type ManualOverride = { key: string; value: SettingValue; raw: string; warningAcknowledged: boolean };
export type Validation = { valid: boolean; errors: string[]; warnings: string[] };
export type Recommendation = { key: string; value: SettingValue; reason: string };
export type ReviewRow = { key: string; value: unknown; reason: string; status: 'accepted' | 'rejected' | 'skipped'; message: string; tier?: string };
export type Review = { settings: Record<string, unknown>; rows: ReviewRow[]; unknownKeys: string[]; overrideErrors: string[] };

function relationshipErrors(entry: RegistryEntry, value: unknown, settings: Record<string, unknown>): string[] {
  if (entry.test_only && !entry.constraints?.length) return []; // Sample annotations are explanatory, not production rules.
  const errors: string[] = [];
  const covered = new Set(entry.constraints?.map(rule => rule.key) ?? []);
  if (entry.printer_limit) covered.add(entry.printer_limit.key);
  for (const key of [...(entry.depends_on ?? []), ...(entry.conflicts ?? [])]) if (!covered.has(key)) errors.push(`Relationship to ${key} has no executable rule; change held for review.`);
  for (const rule of entry.constraints ?? []) {
    if (rule.when_value !== undefined && JSON.stringify(rule.when_value) !== JSON.stringify(value)) continue;
    const other = Object.prototype.hasOwnProperty.call(settings, rule.key) ? settings[rule.key] : undefined;
    const equal = JSON.stringify(other) === JSON.stringify(rule.value);
    const okay = other !== undefined && (rule.operator === 'eq' ? equal : rule.operator === 'ne' ? !equal
      : typeof other === 'number' && typeof rule.value === 'number' && (rule.operator === 'gte' ? other >= rule.value : other <= rule.value));
    if (!okay) errors.push(`Requires ${rule.key} ${rule.operator} ${JSON.stringify(rule.value)}.`);
  }
  return errors;
}

function decimal(text: string): number {
  if (!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(text.trim())) throw new Error('Enter a finite decimal number.');
  const value = Number(text);
  if (!Number.isFinite(value)) throw new Error('Enter a finite decimal number.');
  return value;
}

export function parseManualValue(entry: RegistryEntry, raw: string): SettingValue {
  const text = raw.trim();
  if (!text) throw new Error('An exact value is required.');
  if (text.length > 4096) throw new Error('The value is too long.');
  switch (entry.value_type) {
    case 'number': return decimal(text);
    case 'percent': return decimal(text.endsWith('%') ? text.slice(0, -1) : text);
    case 'boolean':
      if (/^(true|enabled)$/i.test(text)) return true;
      if (/^(false|disabled)$/i.test(text)) return false;
      throw new Error('Use true/enabled or false/disabled.');
    case 'enum': {
      const match = entry.allowed_values?.find(value => String(value) === text);
      if (match === undefined) throw new Error('Choose a registry-allowed value.');
      return match;
    }
    case 'list': {
      const value: unknown = JSON.parse(text);
      if (!Array.isArray(value)) throw new Error('Enter a JSON array.');
      return value;
    }
    case 'string': return text;
  }
}

export function validateSetting(entry: RegistryEntry, value: unknown, printer: Record<string, unknown>): Validation {
  const errors: string[] = [], warnings: string[] = [];
  const numeric = entry.value_type === 'number' || entry.value_type === 'percent';
  if ((numeric && (typeof value !== 'number' || !Number.isFinite(value))) ||
      (entry.value_type === 'boolean' && typeof value !== 'boolean') ||
      (entry.value_type === 'string' && (typeof value !== 'string' || !value.trim() || value.length > 4096)) ||
      (entry.value_type === 'list' && (!Array.isArray(value) || value.length > 100))) errors.push(`Value must match the registry type: ${entry.value_type}.`);
  if (entry.value_type === 'enum' && !entry.allowed_values?.some(allowed => JSON.stringify(allowed) === JSON.stringify(value))) errors.push('Value is not in allowed_values.');
  if (errors.length) return { valid: false, errors, warnings };
  if (numeric) {
    const number = value as number;
    const hard = entry.orca_allowed_range, safe = entry.safe_range;
    if ((hard?.min != null && number < hard.min) || (hard?.max != null && number > hard.max)) errors.push(`Outside registry hard range ${hard?.min ?? '−∞'}–${hard?.max ?? '∞'}.`);
    if ((safe?.min != null && number < safe.min) || (safe?.max != null && number > safe.max)) warnings.push(`Outside recommended range ${safe?.min ?? '−∞'}–${safe?.max ?? '∞'}; technically allowed only if hard limits pass.`);
  }
  for (const rule of entry.validation_rules ?? []) {
    if (rule === 'must_be_percent' && (typeof value !== 'number' || value < 0 || value > 100)) errors.push('Percent must be between 0 and 100.');
    else if (rule === 'must_be_boolean' && typeof value !== 'boolean') errors.push('Boolean value required.');
    else if (rule === 'must_be_non_negative' && (typeof value !== 'number' || value < 0)) errors.push('Value cannot be negative.');
    else if (rule === 'printer_ratio') {
      const limit = entry.printer_limit;
      const source = limit ? printer[limit.key] : undefined;
      const sources = Array.isArray(source) ? source : [source];
      const references = sources.map(scalar => { try { return typeof scalar === 'number' ? scalar : typeof scalar === 'string' ? decimal(scalar) : NaN; } catch { return NaN; } });
      if (!limit || !references.length || references.some(r => !Number.isFinite(r) || r <= 0) || typeof value !== 'number') errors.push('Required printer limit is unavailable.');
      else if (references.some(reference => (limit.min_ratio != null && value < reference * limit.min_ratio - 1e-9) || (limit.max_ratio != null && value > reference * limit.max_ratio + 1e-9))) errors.push(`Outside registry limits for one or more printer nozzles (${limit.key}).`);
    } else if (!['must_be_percent', 'must_be_boolean', 'must_be_non_negative'].includes(rule)) errors.push(`Unsupported validation rule: ${rule}.`);
  }
  return { valid: errors.length === 0, errors, warnings };
}

export function evaluateRecommendations(registry: SettingRegistry, base: Record<string, unknown>, overrides: ManualOverride[], recommendations: unknown,
  printer: Record<string, unknown>, options: { deep: boolean; triggers: string[] }): Review {
  const settings = structuredClone(base);
  const rows: ReviewRow[] = [], overrideErrors: string[] = [];
  const locked = new Set<string>();
  for (const override of overrides) {
    const entry = registry.byKey.get(override.key);
    if (!entry || locked.has(override.key)) { overrideErrors.push(`Unknown or duplicate override: ${override.key}.`); continue; }
    if (!registry.testOnly && entry.profile_scope !== 'process') { overrideErrors.push(`${entry.display_name}: printer and filament presets cannot be overridden by print optimization.`); continue; }
    locked.add(override.key);
    const result = validateSetting(entry, override.value, printer);
    let exact = false;
    try { exact = JSON.stringify(parseManualValue(entry, override.raw)) === JSON.stringify(override.value); } catch { /* Reject corrupted persisted overrides. */ }
    if (!result.valid || !exact || (result.warnings.length && !override.warningAcknowledged)) {
      overrideErrors.push(`${entry.display_name}: ${[...result.errors, ...(!exact ? ['Stored exact value does not match.'] : []), ...(result.warnings.length && !override.warningAcknowledged ? ['Risk warning needs acknowledgement.'] : [])].join(' ')}`);
    } else settings[override.key] = structuredClone(override.value);
  }
  if (!Array.isArray(recommendations) || recommendations.length > 10000) throw new Error('Provider recommendations must be a bounded array.');
  const counts = new Map<string, number>();
  for (const candidate of recommendations) if (candidate && typeof candidate.key === 'string') counts.set(candidate.key, (counts.get(candidate.key) ?? 0) + 1);
  for (const candidate of recommendations) {
    if (!candidate || typeof candidate !== 'object' || typeof candidate.key !== 'string' || typeof candidate.reason !== 'string' || !Object.prototype.hasOwnProperty.call(candidate, 'value')) {
      rows.push({ key: '(invalid)', value: null, reason: '', status: 'rejected', message: 'Malformed provider recommendation.' }); continue;
    }
    const { key, value, reason } = candidate;
    const entry = registry.byKey.get(key);
    const row: ReviewRow = { key, value, reason: reason.slice(0, 1000), status: 'skipped', message: '', tier: entry?.evaluation_tier };
    if (!entry) row.message = 'Unknown setting preserved unchanged.';
    else if (!registry.testOnly && entry.profile_scope !== 'process') { row.status = 'rejected'; row.message = 'Printer and filament presets are preserved; only process settings can be optimized.'; }
    else if ((counts.get(key) ?? 0) > 1) { row.status = 'rejected'; row.message = 'Duplicate recommendations are ambiguous.'; }
    else if (locked.has(key)) row.message = 'Manual Override is protected; provider cannot change it.';
    else if (overrideErrors.length) { row.status = 'rejected'; row.message = 'Fix invalid Manual Overrides before applying recommendations.'; }
    else if ((entry.evaluation_tier === 'advanced' && !options.deep) || (entry.evaluation_tier === 'conditional' && !options.deep && !entry.conditional_triggers?.some(trigger => options.triggers.includes(trigger)))) row.message = 'Not selected by registry evaluation tier/triggers.';
    else {
      const result = validateSetting(entry, value, printer);
      if (entry.sensitive && !registry.testOnly) result.errors.push('Sensitive settings require an exact Manual Override; automated changes are held.');
      result.valid = result.errors.length === 0;
      if (!result.valid) { row.status = 'rejected'; row.message = result.errors.join(' '); }
      else if (result.warnings.length) row.message = `${result.warnings.join(' ')} Recommendation held for manual review.`;
      else { row.status = 'accepted'; row.message = registry.testOnly ? 'Accepted into the local test preview.' : 'Accepted by local validation; export revalidates before writing.'; settings[key] = structuredClone(value); }
    }
    rows.push(row);
  }
  // Validate the combined result, then repeat after rollback so dependencies on
  // a rejected change cannot remain accepted. Overrides block the whole result.
  let changed = true;
  while (changed) {
    changed = false;
    for (const row of rows.filter(r => r.status === 'accepted')) {
      const entry = registry.byKey.get(row.key)!;
      const errors = relationshipErrors(entry, settings[row.key], settings);
      if (errors.length) { row.status = 'rejected'; row.message = errors.join(' '); if (Object.prototype.hasOwnProperty.call(base, row.key)) settings[row.key] = structuredClone(base[row.key]); else delete settings[row.key]; changed = true; }
    }
  }
  for (const override of overrides) {
    const entry = registry.byKey.get(override.key);
    if (entry) overrideErrors.push(...relationshipErrors(entry, override.value, settings).map(text => `${entry.display_name}: ${text}`));
  }
  if (overrideErrors.length) for (const row of rows) if (row.status === 'accepted') { row.status = 'rejected'; row.message = 'Invalid combined Manual Overrides block all changes.'; }
  return { settings: overrideErrors.length ? structuredClone(base) : settings, rows, unknownKeys: unknownSettings(registry, base), overrideErrors };
}

export function displaySettingValue(value: unknown): string {
  return typeof value === 'string' ? value : JSON.stringify(value) ?? '(missing)';
}
