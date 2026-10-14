import { Ajv2020 } from 'ajv/dist/2020.js';
import { zip, unzipSync, strToU8, strFromU8 } from 'three/examples/jsm/libs/fflate.module.js';
import { importModelFile, disposeObject3D, type ImportedModel, type ModelTransform } from './modelImport.ts';
import { applyModelTransform } from './modelTransform.ts';
import type { OrcaSelection } from './orca.ts';
import type { ManualOverride, Review } from './settingValidation.ts';
import type { FilamentSlot } from './modelColors.ts';

export type ProjectInputs = {
  description: string; prompt: string; orientationConfirmed: boolean;
  orientationPreference?: 'keep' | 'allow';
  answers: Partial<Record<'purpose' | 'priority' | 'material' | 'supports', string>>;
  safeDefaultsAccepted: boolean; selectedPresets: string[];
  aiPassType: 'Standard Optimization' | 'Deep Pass' | 'Premium Deep Pass';
  reviewGoal: string; reviewDeep: boolean;
  filamentSlots?: FilamentSlot[]; partFilaments?: Record<string, number>;
};
export const defaultProjectInputs = (): ProjectInputs => ({ description: '', prompt: '', orientationConfirmed: false,
  orientationPreference: 'keep',
  answers: {}, safeDefaultsAccepted: false, selectedPresets: [], aiPassType: 'Standard Optimization', reviewGoal: 'Balanced test print', reviewDeep: false });
export type ProjectSetup = { selection: OrcaSelection; names: { machine: string; filament: string; process: string } };
export type SavedReview = Review & { registryVersion: string; description: string; deep: boolean; savedAt: string };
export type ProjectManifest = {
  kind: 'AutoSlicerProject'; version: 1; savedAt: string;
  model: { fileName: string; byteLength: number; format: 'stl' | '3mf'; sha256: string; transform: ModelTransform };
  inputs: ProjectInputs; setup: ProjectSetup; overrides: ManualOverride[]; review: SavedReview | null;
};
export const maximumProjectBytes = 64 * 1024 * 1024;
const maximumManifestBytes = 1024 * 1024;
const text = (maxLength = 4096) => ({ type: 'string', maxLength });
const object = (properties: Record<string, unknown>, required = Object.keys(properties)) => ({ type: 'object', properties, required, additionalProperties: false });
const strings = (maxItems = 100, maxLength = 4096) => ({ type: 'array', maxItems, items: text(maxLength) });
const vector = (minimum: number, maximum: number) => ({ type: 'array', minItems: 3, maxItems: 3, items: { type: 'number', minimum, maximum } });
const validateManifest = new Ajv2020({ strict: true, allErrors: true }).compile<ProjectManifest>(object({
  kind: { const: 'AutoSlicerProject' }, version: { const: 1 }, savedAt: text(40),
  model: object({ fileName: { ...text(180), pattern: '^[^/\\\\<>:"|?*\\u0000-\\u001f]+\\.(?:[sS][tT][lL]|3[mM][fF])$' },
    byteLength: { type: 'integer', minimum: 1, maximum: maximumProjectBytes }, format: { enum: ['stl', '3mf'] },
    sha256: { type: 'string', pattern: '^[a-f0-9]{64}$' },
    transform: object({ position: vector(-10000, 10000), rotation: vector(-3600, 3600), scale: vector(0.01, 10000) }) }),
  inputs: object({ description: text(16000), prompt: text(16000), orientationConfirmed: { type: 'boolean' },
    orientationPreference: { enum: ['keep','allow'] },
    answers: object({ purpose: text(), priority: text(), material: text(), supports: text() }, []),
    safeDefaultsAccepted: { type: 'boolean' }, selectedPresets: strings(100, 200),
    aiPassType: { enum: ['Standard Optimization', 'Deep Pass', 'Premium Deep Pass'] }, reviewGoal: text(16000), reviewDeep: { type: 'boolean' },
    filamentSlots: { type: 'array', minItems: 1, maxItems: 64, items: object({ profileId: text(), profileName: text(), color: { type: 'string', pattern: '^#[0-9a-fA-F]{6}$' }, tool: { type: 'integer', minimum: 1, maximum: 64 } }) },
    partFilaments: { type: 'object', maxProperties: 10000, propertyNames: { pattern: '^part-[1-9][0-9]*$' }, additionalProperties: { type: 'integer', minimum: 1, maximum: 64 } }
  }, ['description','prompt','orientationConfirmed','answers','safeDefaultsAccepted','selectedPresets','aiPassType','reviewGoal','reviewDeep']),
  setup: object({ selection: object({ machine: text(), filament: text(), process: text(), bed: text(200) }),
    names: object({ machine: text(), filament: text(), process: text() }) }),
  overrides: { type: 'array', maxItems: 1000, items: object({ key: { ...text(200), pattern: '^[a-zA-Z][a-zA-Z0-9_]*$' },
    raw: text(), value: { anyOf: [{ type: 'number' }, { type: 'boolean' }, text(), { type: 'array', maxItems: 100, items: {} }] }, warningAcknowledged: { type: 'boolean' } }) },
  review: { anyOf: [{ type: 'null' }, object({ registryVersion: text(100), description: text(512000), deep: { type: 'boolean' }, savedAt: text(40),
    settings: { type: 'object', maxProperties: 1000 }, unknownKeys: strings(10000, 200), overrideErrors: strings(1000),
    rows: { type: 'array', maxItems: 10000, items: object({ key: text(200), value: {}, reason: text(1000),
      status: { enum: ['accepted', 'rejected', 'skipped'] }, message: text(4096), tier: { enum: ['core', 'conditional', 'advanced'] } }, ['key', 'value', 'reason', 'status', 'message']) } })] }
}));

export function checkProjectManifest(value: unknown): ProjectManifest {
  if (!validateManifest(value)) throw new Error('Invalid or unsupported AutoSlicer project. Its version, fields, or values are not supported.');
  if (value.model.fileName.split('.').pop()?.toLowerCase() !== value.model.format) throw new Error('Project model format does not match its filename.');
  if (new Set(value.overrides.map(override => override.key)).size !== value.overrides.length || value.overrides.some(override => ['constructor', 'prototype', '__proto__'].includes(override.key))) throw new Error('Project has duplicate or reserved overrides.');
  if (value.review && Object.keys(value.review.settings).some(key => !/^test_[a-zA-Z0-9_]+$/.test(key))) throw new Error('Saved review may contain synthetic preview values only.');
  return value;
}

async function digest(bytes: Uint8Array) {
  const hash = await crypto.subtle.digest('SHA-256', new Uint8Array(bytes).buffer);
  return Array.from(new Uint8Array(hash), value => value.toString(16).padStart(2, '0')).join('');
}

export async function encodeProject(model: ImportedModel, state: Pick<ProjectManifest, 'inputs' | 'setup' | 'overrides' | 'review'>): Promise<Uint8Array> {
  if (model.sourceBytes.length > maximumProjectBytes) throw new Error('Saving a project currently supports embedded models up to 64 MB.');
  const manifest = checkProjectManifest({ kind: 'AutoSlicerProject', version: 1, savedAt: new Date().toISOString(),
    model: { fileName: model.fileName, format: model.format, byteLength: model.sourceBytes.length, sha256: await digest(model.sourceBytes), transform: model.transform }, ...state });
  const json = strToU8(JSON.stringify(manifest));
  if (json.length > maximumManifestBytes) throw new Error('Project metadata exceeds the 1 MB limit.');
  return new Promise((resolve, reject) => zip({ 'manifest.json': json, [`model.${model.format}`]: model.sourceBytes }, { level: 6 }, (error, bytes) => {
    if (error) reject(new Error('Could not package the AutoSlicer project.'));
    else if (bytes.length > maximumProjectBytes) reject(new Error('Project archive exceeds the 64 MB limit.'));
    else resolve(bytes);
  }));
}

export async function decodeProject(bytes: Uint8Array): Promise<{ manifest: ProjectManifest; model: ImportedModel }> {
  if (!bytes.length || bytes.length > maximumProjectBytes) throw new Error('Project is empty or exceeds the 64 MB limit.');
  const names = new Set<string>();
  let files: Record<string, Uint8Array>;
  try {
    files = unzipSync(bytes, { filter: entry => {
      if (!['manifest.json', 'model.stl', 'model.3mf'].includes(entry.name) || names.has(entry.name) || names.size >= 2) throw new Error('Unexpected project archive entry.');
      names.add(entry.name);
      if (entry.originalSize > (entry.name === 'manifest.json' ? maximumManifestBytes : maximumProjectBytes)) throw new Error('Project entry exceeds the size limit.');
      return true;
    } });
  } catch { throw new Error('Project archive is corrupt, unsafe, or oversized.'); }
  if (!files['manifest.json']) throw new Error('Project manifest is missing.');
  let manifest: ProjectManifest;
  try { manifest = checkProjectManifest(JSON.parse(strFromU8(files['manifest.json']))); }
  catch (error) { throw new Error(error instanceof Error ? error.message : 'Invalid project metadata.'); }
  const source = files[`model.${manifest.model.format}`];
  if (names.size !== 2 || !source || source.length !== manifest.model.byteLength || await digest(source) !== manifest.model.sha256) throw new Error('Embedded model is missing, changed, or corrupt.');
  const model = await importModelFile(new File([new Uint8Array(source).buffer], manifest.model.fileName));
  try { return { manifest, model: applyModelTransform(model, manifest.model.transform) }; }
  catch (error) { disposeObject3D(model.object); throw error; }
}
