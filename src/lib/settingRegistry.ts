import { Ajv2020 } from 'ajv/dist/2020.js';
import schema from '../../data/setting-registry/setting.schema.json' with { type: 'json' };

export type SettingValue = number | boolean | string | unknown[];
type Range = { min?: number | null; max?: number | null };
export type RegistryEntry = {
  orca_key: string; display_name: string; category: string; profile_scope: string;
  value_type: 'number' | 'percent' | 'boolean' | 'enum' | 'string' | 'list';
  evaluation_tier: 'core' | 'conditional' | 'advanced'; simple_description: string;
  tags: string[]; requires_validation: boolean; test_only?: boolean; test_base_value?: SettingValue;
  safe_range?: Range | null; orca_allowed_range?: Range | null; common_values?: SettingValue[];
  allowed_values?: SettingValue[]; conditional_triggers?: string[]; validation_rules?: string[];
  printer_limit?: { key: string; min_ratio?: number; max_ratio?: number };
  unit?: string | null; detailed_description?: string; depends_on?: string[]; conflicts?: string[]; sensitive?: boolean;
  orca_format?: 'native' | 'string' | 'percent-string' | 'boolean-string' | 'single-string-list';
  constraints?: { key: string; operator: 'eq' | 'ne' | 'gte' | 'lte'; value: SettingValue; when_value?: SettingValue }[];
};
export type SettingRegistry = { version: string; testOnly: boolean; supportedVersions: string[]; entries: RegistryEntry[]; byKey: Map<string, RegistryEntry> };
const ajv = new Ajv2020({ allErrors: true, strict: true });
const validateEntry = ajv.compile<RegistryEntry>(schema);
const forbiddenKeys = new Set(['__proto__', 'prototype', 'constructor']);

export function loadRegistry(metadata: unknown, entries: unknown): SettingRegistry {
  if (!metadata || typeof metadata !== 'object') throw new Error('Registry metadata is missing.');
  const meta = metadata as Record<string, unknown>;
  if (typeof meta.registry_version !== 'string' || !meta.registry_version.trim() || typeof meta.test_only !== 'boolean') {
    throw new Error('Registry metadata needs a version and explicit test_only flag.');
  }
  if (!Array.isArray(entries) || entries.length > 10000 || entries.length !== meta.known_setting_count) throw new Error('Registry entry count is invalid.');
  const byKey = new Map<string, RegistryEntry>();
  for (const candidate of entries) {
    if (!validateEntry(candidate)) throw new Error(`Invalid registry entry: ${ajv.errorsText(validateEntry.errors)}`);
    if (forbiddenKeys.has(candidate.orca_key) || byKey.has(candidate.orca_key)) throw new Error('Registry has a reserved or duplicate setting key.');
    if (meta.test_only && (!candidate.test_only || !candidate.orca_key.startsWith('test_'))) throw new Error('Sample entries must be explicitly synthetic test settings.');
    if (!meta.test_only && (candidate.test_only || candidate.orca_key.startsWith('test_') || !candidate.orca_format)) throw new Error('Production entries require explicit Orca formatting and cannot contain synthetic keys.');
    if ((candidate.orca_format === 'percent-string' && candidate.value_type !== 'percent') || (candidate.orca_format === 'boolean-string' && candidate.value_type !== 'boolean')
      || (candidate.value_type === 'list' && candidate.orca_format && candidate.orca_format !== 'native')) throw new Error('Registry value type and Orca formatter do not match.');
    if (candidate.constraints?.some(rule => forbiddenKeys.has(rule.key))) throw new Error('Constraints cannot use reserved setting keys.');
    const hasHardLimit = candidate.orca_allowed_range?.min != null || candidate.orca_allowed_range?.max != null;
    if (!meta.test_only && ['number', 'percent'].includes(candidate.value_type) && !hasHardLimit && !candidate.validation_rules?.includes('printer_ratio')
      && !(candidate.value_type === 'percent' && candidate.validation_rules?.includes('must_be_percent'))) throw new Error('Production numeric settings require declared hard or printer limits.');
    for (const range of [candidate.safe_range, candidate.orca_allowed_range]) {
      if (range?.min != null && range.max != null && range.min > range.max) throw new Error(`Reversed range for ${candidate.orca_key}.`);
    }
    const safe = candidate.safe_range, hard = candidate.orca_allowed_range;
    if ((safe?.min != null && hard?.min != null && safe.min < hard.min) || (safe?.max != null && hard?.max != null && safe.max > hard.max)) throw new Error(`Safe range exceeds hard limits for ${candidate.orca_key}.`);
    if (candidate.printer_limit?.min_ratio != null && candidate.printer_limit.max_ratio != null && candidate.printer_limit.min_ratio > candidate.printer_limit.max_ratio) throw new Error('Printer ratios are reversed.');
    if (candidate.value_type === 'enum' && !candidate.allowed_values?.length) throw new Error('Enum entries require allowed_values; common_values are not limits.');
    byKey.set(candidate.orca_key, structuredClone(candidate));
  }
  const versions = meta.supported_orca_versions ?? [];
  if (!Array.isArray(versions) || versions.some(v => typeof v !== 'string' || !/^\d+\.\d+\.\d+$/.test(v)) || (!meta.test_only && !versions.length)) throw new Error('Production registries require explicit supported Orca versions.');
  return { version: meta.registry_version, testOnly: meta.test_only, supportedVersions: versions, entries: [...byKey.values()], byKey };
}

export function unknownSettings(registry: SettingRegistry, settings: Record<string, unknown>): string[] {
  // Report keys only; unknown values are retained, not printed in reports or sent elsewhere.
  return Object.keys(settings).filter(key => !registry.byKey.has(key)).sort();
}
