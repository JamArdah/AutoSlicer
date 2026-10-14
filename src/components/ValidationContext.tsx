import { createContext, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import metadata from '../../data/setting-registry/registry.meta.json';
import entries from '../../data/setting-registry/settings.sample.json';
import { loadRegistry, type SettingRegistry } from '../lib/settingRegistry';
import { evaluateRecommendations, parseManualValue, validateSetting, type ManualOverride, type Review, type Recommendation } from '../lib/settingValidation';
import { requestRecommendations } from '../lib/aiProviders';
import { useOrca } from './OrcaContext';
import { useModelProject } from './ModelProjectContext';
import { useLocalData } from './LocalDataContext';
import { registryBase } from '../lib/registryExport';
import { reviewInputStamp } from '../lib/workflow';
import { useFilaments } from './FilamentContext';
import { projectSettings } from '../lib/projectExport';
import { protectedProfileKeys } from '../lib/filamentSettings';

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
  const { importedModel, analysis, inputs, setHistoricalReview, origin } = useModelProject();
  const local = useLocalData();
  const colors = useFilaments();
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
  const overrideModelId = useRef<string | null>(null);
  useEffect(() => {
    if (importedModel?.id !== overrideModelId.current) {
      overrideModelId.current = importedModel?.id ?? null;
      if (origin === 'import') setOverrides([]);
    }
  }, [importedModel?.id, origin]);
  const stamp = JSON.stringify([importedModel?.id, importedModel?.revision, reviewInputStamp(inputs), selection, resolved, overrides, registry?.version, local.preferences, local.records.filter(r => r.kind === 'lesson')]);
  useEffect(() => { setReview(null); }, [stamp]);

  function persist(next: ManualOverride[]) {
    // Overrides belong to the current project; project save/recovery persists them.
    setOverrides(next); setStorageError(''); setReview(null);
  }

  function saveOverride(key: string, raw: string, acknowledge: boolean) {
    if (!importedModel) throw new Error('Import a model before adding project overrides.');
    if (raw.length > 4096) throw new Error('Keep the exact manual value under 4,096 characters.');
    const entry = registry?.byKey.get(key);
    if (!entry) throw new Error('Choose a registered setting. Unknown settings cannot be overridden.');
    if (!registry?.testOnly && entry.profile_scope !== 'process') throw new Error('Only print process settings can be overridden. Printer and filament presets remain unchanged.');
    if (!registry?.testOnly && colors.setup) { const p = projectSettings(colors.setup); if (protectedProfileKeys(p.originals[0], p.originals[1], p.originals.slice(2)).has(key)) throw new Error('This setting belongs to the printer, filament or project mapping and cannot be overridden.'); }
    const value = parseManualValue(entry, raw);
    const result = validateSetting(entry, value, printerSettings);
    if (!result.valid) throw new Error(result.errors.join(' '));
    if (result.warnings.length && !acknowledge) throw new Error('Acknowledge the risk warning before saving.');
    persist([...overrides.filter(override => override.key !== key), { key, raw: raw.trim(), value, warningAcknowledged: acknowledge }]);
  }

  function runMock(description: string, deep: boolean, triggers: string[]) {
    if (!registry) throw new Error(registryError || 'Registry is unavailable.');
    if (description.length > 512000) throw new Error('Reduce the description or selected custom instructions before running the review.');
    if (!registry.testOnly && (!colors.ready || !colors.setup)) throw new Error('Complete the filament and nozzle setup before reviewing print changes.');
    const rawBase = !registry.testOnly && colors.setup ? projectSettings(colors.setup).settings : Object.assign({}, ...resolved.map(profile => profile.settings));
    const base = registry.testOnly ? rawBase : registryBase(registry, rawBase);
    for (const entry of registry.entries) if (entry.test_only && entry.test_base_value !== undefined) base[entry.orca_key] = structuredClone(entry.test_base_value);
    const result = requestRecommendations('mock', { registry, description, overrides, geometry: analysis.result, orientationPreference: inputs.orientationPreference ?? 'keep',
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
