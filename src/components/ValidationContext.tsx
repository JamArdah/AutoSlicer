import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import metadata from '../../data/setting-registry/registry.meta.json';
import entries from '../../data/setting-registry/settings.sample.json';
import { loadRegistry, type SettingRegistry } from '../lib/settingRegistry';
import { evaluateRecommendations, parseManualValue, validateSetting, type ManualOverride, type Review, type Recommendation } from '../lib/settingValidation';
import { requestRecommendations } from '../lib/aiProviders';
import { useOrca } from './OrcaContext';
import { useModelProject } from './ModelProjectContext';
import { useLocalData } from './LocalDataContext';
import { registryBase } from '../lib/registryExport';

const storageKey = 'autoslicer-test-overrides-v1';
type ValidationContextValue = {
  registry: SettingRegistry | null; registryError: string; storageError: string;
  printerSettings: Record<string, unknown>; overrides: ManualOverride[]; review: (Review & { description: string; deep: boolean; triggers: string[]; recommendations: Recommendation[]; fingerprint: string }) | null;
  fingerprint: string;
  saveOverride: (key: string, raw: string, acknowledge: boolean) => void;
  removeOverride: (key: string) => void;
  runMock: (description: string, deep: boolean, triggers: string[]) => void;
  replaceOverrides: (values: ManualOverride[]) => void;
  importRegistry: (value: unknown) => void; resetRegistry: () => void;
};
const ValidationContext = createContext<ValidationContextValue | null>(null);

export function ValidationProvider({ children }: { children: ReactNode }) {
  const { resolved, selection } = useOrca();
  const { importedModel, inputs, setHistoricalReview } = useModelProject();
  const local = useLocalData();
  const [{ registry, registryError }, setRegistry] = useState(() => {
    try {
      const stored = localStorage.getItem('autoslicer-registry-v1');
      const bundle = stored ? JSON.parse(stored) : { metadata, entries };
      return { registry: loadRegistry(bundle.metadata, bundle.entries), registryError: '' };
    }
    catch (error) { return { registry: null, registryError: error instanceof Error ? error.message : 'Registry could not load.' }; }
  });
  const [storageError, setStorageError] = useState('');
  const [overrides, setOverrides] = useState<ManualOverride[]>([]);
  const [review, setReview] = useState<ValidationContextValue['review']>(null);
  const printerSettings = useMemo(() => resolved.find(profile => profile.id === selection.machine)?.settings ?? {}, [resolved, selection.machine]);
  useEffect(() => {
    try {
      const stored = window.localStorage.getItem(storageKey);
      if (!stored) return;
      const values: unknown = JSON.parse(stored);
      if (!Array.isArray(values) || values.length > 1000 || values.some(value => !value || typeof value.key !== 'string' || typeof value.raw !== 'string' || typeof value.warningAcknowledged !== 'boolean')) throw new Error('Stored test overrides are malformed; they were not restored.');
      setOverrides(values);
    } catch (error) { setStorageError(error instanceof Error ? error.message : 'Stored overrides could not load.'); }
  }, []);
  const stamp = JSON.stringify([importedModel?.id, importedModel?.revision, inputs, selection, resolved, overrides, registry?.version, local.preferences, local.records.filter(r => r.kind === 'lesson')]);
  useEffect(() => { setReview(null); }, [stamp]);

  function persist(next: ManualOverride[]) {
    try { window.localStorage.setItem(storageKey, JSON.stringify(next)); }
    catch { throw new Error('Could not save overrides locally. No changes were saved.'); }
    setOverrides(next); setStorageError(''); setReview(null);
  }

  function saveOverride(key: string, raw: string, acknowledge: boolean) {
    const entry = registry?.byKey.get(key);
    if (!entry) throw new Error('Choose a registered setting. Unknown settings cannot be overridden.');
    const value = parseManualValue(entry, raw);
    const result = validateSetting(entry, value, printerSettings);
    if (!result.valid) throw new Error(result.errors.join(' '));
    if (result.warnings.length && !acknowledge) throw new Error('Acknowledge the risk warning before saving.');
    persist([...overrides.filter(override => override.key !== key), { key, raw: raw.trim(), value, warningAcknowledged: acknowledge }]);
  }

  function runMock(description: string, deep: boolean, triggers: string[]) {
    if (!registry) throw new Error(registryError || 'Registry is unavailable.');
    const rawBase = Object.assign({}, ...resolved.map(profile => profile.settings));
    const base = registry.testOnly ? rawBase : registryBase(registry, rawBase);
    for (const entry of registry.entries) if (entry.test_only && entry.test_base_value !== undefined) base[entry.orca_key] = structuredClone(entry.test_base_value);
    const result = requestRecommendations('mock', { registry, description, overrides,
      lessons: local.preferences.useLessons ? local.records.filter(r => r.kind === 'lesson' && r.enabled).map(r => r.lesson!) : [] });
    const next = { ...evaluateRecommendations(registry, base, overrides, result.recommendations, printerSettings, { deep, triggers }), description, deep, triggers: [...triggers], recommendations: result.recommendations, fingerprint: stamp };
    setReview(next);
    const { fingerprint: _fingerprint, recommendations: _recommendations, triggers: _triggers, ...savedReview } = next;
    setHistoricalReview({ ...savedReview, registryVersion: registry.version, savedAt: new Date().toISOString(),
      settings: Object.fromEntries(Object.entries(next.settings).filter(([key]) => registry.byKey.get(key)?.test_only)) });
  }

  function importRegistry(value: unknown) {
    if (!value || typeof value !== 'object') throw new Error('Choose a registry bundle containing metadata and entries.');
    const bundle = value as { metadata: unknown; entries: unknown };
    const next = loadRegistry(bundle.metadata, bundle.entries);
    const data = JSON.stringify({ metadata: bundle.metadata, entries: bundle.entries });
    if (data.length > 8 * 1024 * 1024) throw new Error('Registry bundle exceeds 8 MB.');
    localStorage.setItem('autoslicer-registry-v1', data); setRegistry({ registry: next, registryError: '' }); setReview(null);
  }
  function resetRegistry() { localStorage.removeItem('autoslicer-registry-v1'); setRegistry({ registry: loadRegistry(metadata, entries), registryError: '' }); setReview(null); }
  return <ValidationContext.Provider value={{ registry, registryError, storageError, printerSettings, overrides, review, fingerprint: stamp, importRegistry, resetRegistry,
    replaceOverrides: values => { setOverrides(values); setReview(null); },
    saveOverride, removeOverride: key => persist(overrides.filter(override => override.key !== key)), runMock }}>{children}</ValidationContext.Provider>;
}

export function useValidation() {
  const context = useContext(ValidationContext);
  if (!context) throw new Error('ValidationProvider is required.');
  return context;
}
