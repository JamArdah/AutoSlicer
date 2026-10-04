// Local device storage only. No provider credentials or network paths belong here.
export const policyVersion = 'mvp-local-1';
export type Preferences = {
  consentVersion: string; consentAt: string; analysisMode: 'full' | 'summary';
  photoAnalysis: boolean; shareLogicErrors: boolean; shareFeedback: boolean;
  useLessons: boolean; autosave: boolean; defaultGoals: string[]; defaultDeep: boolean;
};
export const defaultPreferences = (): Preferences => ({ consentVersion: '', consentAt: '', analysisMode: 'full',
  photoAnalysis: false, shareLogicErrors: false, shareFeedback: false, useLessons: true,
  autosave: true, defaultGoals: [], defaultDeep: false });
export function checkPreferences(value: unknown): Preferences {
  const v = value as Preferences;
  if (!v || typeof v !== 'object' || !['full', 'summary'].includes(v.analysisMode)
    || typeof v.consentVersion !== 'string' || typeof v.consentAt !== 'string'
    || !['photoAnalysis', 'shareLogicErrors', 'shareFeedback', 'useLessons', 'autosave', 'defaultDeep'].every(key => typeof (v as unknown as Record<string, unknown>)[key] === 'boolean')
    || !Array.isArray(v.defaultGoals) || v.defaultGoals.length > 100 || v.defaultGoals.some(x => typeof x !== 'string' || x.length > 200)) throw new Error('Saved preferences are invalid. Review privacy choices again.');
  // Explicit selection excludes unexpected fields (including credentials).
  return { consentVersion: v.consentVersion.slice(0, 100), consentAt: v.consentAt.slice(0, 40), analysisMode: v.analysisMode,
    photoAnalysis: v.photoAnalysis, shareLogicErrors: v.shareLogicErrors, shareFeedback: v.shareFeedback,
    useLessons: v.useLessons, autosave: v.autosave, defaultGoals: [...v.defaultGoals], defaultDeep: v.defaultDeep };
}
export const failureCategories = ['Bed adhesion / First layer', 'Surface quality', 'Supports', 'Stringing / Retraction',
  'Extrusion', 'Accuracy / Fit', 'Strength / Function', 'Overhangs / Bridges', 'Layer shift / Motion', 'Warping / Cooling',
  'Filament / Material', 'Multi-material / Color', 'Print-in-place', 'Geometry / File', 'Settings logic', 'User expectations'];
export type Feedback = { result: 'good' | 'bad'; categories: string[]; tags: string[]; severity: 'minor' | 'moderate' | 'severe';
  timing: string; cause: string; description: string; photoAnalysisRequested: boolean; photoNames: string[];
  learningType: 'local' | 'logic-candidate' | 'uncertain'; savedAt: string };
export type LibraryRecord = {
  id: string; kind: 'history' | 'recent' | 'recovery' | 'lesson'; name: string; date: string;
  details: Record<string, unknown>; feedback?: Feedback; lesson?: string; enabled?: boolean;
};
export function checkRecord(value: unknown): LibraryRecord {
  const v = value as LibraryRecord;
  if (!v || !/^[a-z0-9-]{1,100}$/.test(v.id) || !['history', 'recent', 'recovery', 'lesson'].includes(v.kind)
    || typeof v.name !== 'string' || v.name.length > 180 || !Number.isFinite(Date.parse(v.date))
    || !v.details || typeof v.details !== 'object' || Array.isArray(v.details)
    || JSON.stringify(v).length > 1024 * 1024) throw new Error('Local library record is malformed or oversized.');
  if (v.feedback) checkFeedback(v.feedback);
  if (v.kind === 'lesson' && (typeof v.lesson !== 'string' || v.lesson.length > 4096 || typeof v.enabled !== 'boolean')) throw new Error('Local lesson is malformed.');
  return structuredClone(v);
}
export function checkFeedback(v: Feedback): Feedback {
  if (!v || !['good', 'bad'].includes(v.result) || !['minor', 'moderate', 'severe'].includes(v.severity)
    || !['local', 'logic-candidate', 'uncertain'].includes(v.learningType)
    || typeof v.photoAnalysisRequested !== 'boolean' || !Number.isFinite(Date.parse(v.savedAt))
    || [v.description, v.timing, v.cause].some(s => typeof s !== 'string' || s.length > 4096)
    || [v.categories, v.tags, v.photoNames].some(a => !Array.isArray(a) || a.length > 100 || a.some(s => typeof s !== 'string' || s.length > 200))
    || v.categories.some(s => !failureCategories.includes(s)) || v.photoNames.length > 5) throw new Error('Feedback is invalid or oversized.');
  return structuredClone(v);
}
export async function photoBytes(file: File): Promise<Uint8Array> {
  if (!file.size || file.size > 5 * 1024 * 1024) throw new Error('Each feedback photo must be under 5 MB.');
  const bytes = new Uint8Array(await file.arrayBuffer());
  const png = bytes.slice(0, 8).join(',') === '137,80,78,71,13,10,26,10';
  const jpeg = bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255;
  const webp = new TextDecoder().decode(bytes.slice(0, 4)) === 'RIFF' && new TextDecoder().decode(bytes.slice(8, 12)) === 'WEBP';
  if (!png && !jpeg && !webp) throw new Error('Choose a PNG, JPEG, or WebP photo.');
  return bytes;
}
let database: Promise<IDBDatabase> | undefined;
function db(): Promise<IDBDatabase> {
  if (!database) database = new Promise((resolve, reject) => {
    const request = indexedDB.open('autoslicer-local-v1', 1);
    request.onupgradeneeded = () => { request.result.createObjectStore('records', { keyPath: 'id' }); request.result.createObjectStore('files'); };
    request.onsuccess = () => { request.result.onversionchange = () => { request.result.close(); database = undefined; }; resolve(request.result); };
    request.onerror = () => { database = undefined; reject(new Error('Local storage could not open.')); };
    request.onblocked = () => { database = undefined; reject(new Error('Close other AutoSlicer windows to update local storage.')); };
  });
  return database;
}
function complete(tx: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => { tx.oncomplete = () => resolve(); tx.onabort = tx.onerror = () => reject(new Error('Local storage failed. Your previous saved data is retained; check free disk space.')); });
}
export async function listRecords(): Promise<LibraryRecord[]> {
  const connection = await db();
  return new Promise((resolve, reject) => {
    const request = connection.transaction('records').objectStore('records').getAll();
    request.onsuccess = () => { try { resolve(request.result.map(checkRecord).sort((a, b) => b.date.localeCompare(a.date))); } catch (e) { reject(e); } };
    request.onerror = () => reject(new Error('Could not read local history.'));
  });
}
export async function readLocalFile(id: string, part: 'project' | 'export' | `photo-${number}`): Promise<Uint8Array> {
  const connection = await db();
  return new Promise((resolve, reject) => {
    const request = connection.transaction('files').objectStore('files').get(`${id}:${part}`);
    request.onsuccess = () => {
      if (!(request.result instanceof Uint8Array) || request.result.length > 64 * 1024 * 1024) reject(new Error('The locally saved file is missing or oversized.'));
      else resolve(request.result);
    };
    request.onerror = () => reject(new Error('Could not read the locally saved file.'));
  });
}
export async function putRecord(value: LibraryRecord, files: Record<string, Uint8Array> = {}): Promise<void> {
  const record = checkRecord(value);
  for (const [part, data] of Object.entries(files)) if (!/^(project|export|photo-[0-4])$/.test(part) || !(data instanceof Uint8Array) || !data.length || data.length > 64 * 1024 * 1024) throw new Error('Local file is invalid or oversized.');
  const connection = await db();
  const tx = connection.transaction(['records', 'files'], 'readwrite');
  const done = complete(tx);
  tx.objectStore('records').put(record);
  if (Object.keys(files).some(part => part.startsWith('photo-'))) for (let i = 0; i < 5; i++) tx.objectStore('files').delete(`${record.id}:photo-${i}`);
  for (const [part, data] of Object.entries(files)) tx.objectStore('files').put(data, `${record.id}:${part}`);
  await done;
}
export async function deleteRecord(id: string): Promise<void> {
  if (!/^[a-z0-9-]{1,100}$/.test(id)) throw new Error('Invalid local record id.');
  const connection = await db();
  const tx = connection.transaction(['records', 'files'], 'readwrite');
  const done = complete(tx); tx.objectStore('records').delete(id);
  for (const part of ['project', 'export', ...Array.from({ length: 5 }, (_, i) => `photo-${i}`)]) tx.objectStore('files').delete(`${id}:${part}`);
  await done;
}
export function downloadLocal(bytes: Uint8Array, name: string, type = 'application/octet-stream') {
  const url = URL.createObjectURL(new Blob([new Uint8Array(bytes).buffer], { type }));
  const link = document.createElement('a'); link.href = url; link.download = name; document.body.append(link); link.click(); link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 60000);
}
