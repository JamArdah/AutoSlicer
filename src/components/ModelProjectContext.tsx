import { createContext, useContext, useEffect, useMemo, useRef, useState, type ChangeEvent, type ReactNode, type Dispatch, type SetStateAction } from "react";
import {
  disposeObject3D,
  importModelFile,
  modelFileAccept,
  type ImportedModel,
  type ModelTransform
} from "../lib/modelImport";
import { applyModelTransform } from '../lib/modelTransform';
import { defaultProjectInputs, type ProjectInputs, type SavedReview } from '../lib/projectFile';
import { useLocalData } from './LocalDataContext';
import { useOrca } from './OrcaContext';
import { analysisSnapshot } from '../lib/analysisSnapshot';
import type { ModelAnalysis } from '../lib/modelAnalysis';
import { recordTransform, stepTransform, type TransformHistory } from '../lib/transformHistory';
import { placementIssue } from '../lib/modelLimits';

export type AnalysisState = { status: 'idle' | 'running' | 'ready' | 'limited'; result: ModelAnalysis | null; message: string };

type ModelImportStatus = "idle" | "loading" | "ready" | "error";

type ModelProjectContextValue = {
  importedModel: ImportedModel | null;
  placementError: string;
  analysis: AnalysisState;
  retryAnalysis: () => void;
  importStatus: ModelImportStatus;
  importError: string | null;
  openModelPicker: () => void;
  clearImportedModel: () => void;
  updateTransform: (transform: ModelTransform, record?: boolean) => void;
  finishTransform: (before: ModelTransform) => void;
  undoTransform: () => void; redoTransform: () => void; canUndo: boolean; canRedo: boolean;
  activeTool: string | null; setActiveTool: Dispatch<SetStateAction<string | null>>;
  uniformScale: boolean; setUniformScale: Dispatch<SetStateAction<boolean>>;
  inputs: ProjectInputs;
  setInputs: Dispatch<SetStateAction<ProjectInputs>>;
  historicalReview: SavedReview | null;
  setHistoricalReview: Dispatch<SetStateAction<SavedReview | null>>;
  origin: 'import' | 'project';
  replaceProject: (model: ImportedModel, inputs: ProjectInputs, review: SavedReview | null) => void;
};

const ModelProjectContext = createContext<ModelProjectContextValue | null>(null);

export function ModelProjectProvider({ children }: { children: ReactNode }) {
  const { preferences } = useLocalData();
  const orca = useOrca();
  const newInputs = () => ({ ...defaultProjectInputs(), selectedPresets: [...preferences.defaultGoals],
    aiPassType: preferences.defaultDeep ? 'Deep Pass' as const : 'Standard Optimization' as const, reviewDeep: preferences.defaultDeep });
  const inputRef = useRef<HTMLInputElement | null>(null);
  const activeModelRef = useRef<ImportedModel | null>(null);
  const importSequenceRef = useRef(0);
  const [importedModel, setImportedModel] = useState<ImportedModel | null>(null);
  const [importStatus, setImportStatus] = useState<ModelImportStatus>("idle");
  const [importError, setImportError] = useState<string | null>(null);
  const [inputs, setInputs] = useState<ProjectInputs>(newInputs);
  const [historicalReview, setHistoricalReview] = useState<SavedReview | null>(null);
  const [origin, setOrigin] = useState<'import' | 'project'>('import');
  const [activeTool, setActiveTool] = useState<string | null>(null);
  const [uniformScale, setUniformScale] = useState(true);
  const placementError = useMemo(() => importedModel && orca.buildVolume ? placementIssue(importedModel, orca.buildVolume) : '', [importedModel, orca.buildVolume]);
  const [history, setHistory] = useState<TransformHistory>({ past: [], future: [] });
  const historyRef = useRef(history); historyRef.current = history;
  const [analysisAttempt, setAnalysisAttempt] = useState(0);
  const diameters = [...new Set((inputs.filamentSlots?.length ? inputs.filamentSlots.map(s => s.tool - 1) : [0])
    .map(i => Number(orca.printer?.nozzleDiameters[i])).filter(n => Number.isFinite(n) && n > 0))];
  const analysisKey = JSON.stringify([importedModel?.id, importedModel?.revision, diameters, analysisAttempt]);
  const [analysisValue, setAnalysisValue] = useState<AnalysisState & { key: string }>({ key: '', status: 'idle', result: null, message: '' });
  const analysis: AnalysisState = !importedModel ? { status: 'idle', result: null, message: '' }
    : analysisValue.key === analysisKey ? { status: analysisValue.status, result: analysisValue.result, message: analysisValue.message } : { status: 'running', result: null, message: '' };

  useEffect(() => {
    if (!importedModel) return;
    let worker: Worker | null = null, deadline: ReturnType<typeof setTimeout> | undefined;
    const fail = (message: string) => { worker?.terminate(); setAnalysisValue({ key: analysisKey, status: 'limited', result: null, message }); };
    // Wait for transform dragging to settle; cancel the preceding snapshot/worker on every edit.
    const timer = setTimeout(() => {
      try {
        const snapshot = analysisSnapshot(importedModel, diameters);
        worker = new Worker(new URL('../lib/modelAnalysis.worker.ts', import.meta.url), { type: 'module' });
        deadline = setTimeout(() => fail('Analysis exceeded its 15-second budget. Model preparation remains available; review geometry in Orca.'), 15000);
        worker.onmessage = event => {
          clearTimeout(deadline); worker?.terminate();
          if (event.data.error) fail(event.data.error);
          else setAnalysisValue({ key: analysisKey, status: 'ready', result: event.data.result, message: '' });
        };
        worker.onerror = () => { clearTimeout(deadline); fail('Model analysis could not finish. Model preparation remains available; review geometry in Orca.'); };
        worker.postMessage(snapshot, snapshot.meshes.map(m => m.positions.buffer));
      } catch (error) { clearTimeout(deadline); fail(error instanceof Error ? error.message : 'Model analysis could not finish.'); }
    }, 200);
    return () => { clearTimeout(timer); clearTimeout(deadline); worker?.terminate(); };
  }, [analysisKey]);

  useEffect(() => {
    activeModelRef.current = importedModel;
  }, [importedModel]);

  useEffect(() => {
    return () => {
      if (activeModelRef.current) {
        disposeObject3D(activeModelRef.current.object);
      }
    };
  }, []);

  function openModelPicker() {
    setImportError(null);
    inputRef.current?.click();
  }

  function updateTransform(transform: ModelTransform, record = true) {
    const model = activeModelRef.current;
    if (!model) return;
    const next = applyModelTransform(model, transform);
    if (record) { const nextHistory = recordTransform(historyRef.current, model.transform, next.transform); historyRef.current = nextHistory; setHistory(nextHistory); }
    activeModelRef.current = next;
    setImportedModel(next);
    setInputs(current => ({ ...current, orientationConfirmed: false }));
  }
  function finishTransform(before: ModelTransform) {
    if (!activeModelRef.current) return;
    const next = recordTransform(historyRef.current, before, activeModelRef.current.transform); historyRef.current = next; setHistory(next);
  }
  function historyStep(redo: boolean) {
    if (!activeModelRef.current || importStatus === 'loading') return;
    const next = stepTransform(historyRef.current, activeModelRef.current.transform, redo); if (!next) return;
    updateTransform(next.transform, false); historyRef.current = next.history; setHistory(next.history);
  }
  useEffect(() => { historyRef.current = { past: [], future: [] }; setHistory(historyRef.current); }, [importedModel?.id]);

  function clearImportedModel() {
    importSequenceRef.current += 1;
    activeModelRef.current = null;
    setInputs(newInputs()); setHistoricalReview(null); setOrigin('import');
    setImportedModel((current) => {
      if (current) {
        window.setTimeout(() => disposeObject3D(current.object), 0);
      }
      return null;
    });
    setImportStatus("idle");
    setImportError(null);
  }

  function replaceProject(model: ImportedModel, nextInputs: ProjectInputs, review: SavedReview | null) {
    importSequenceRef.current += 1;
    activeModelRef.current = model;
    setImportedModel(current => { if (current) window.setTimeout(() => disposeObject3D(current.object), 0); return model; });
    setInputs(nextInputs); setHistoricalReview(review); setOrigin('project');
    setImportStatus('ready'); setImportError(null);
  }

  async function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";

    if (!file) {
      return;
    }

    const sequence = importSequenceRef.current + 1;
    importSequenceRef.current = sequence;
    setImportStatus("loading");
    setImportError(null);

    try {
      const nextModel = await importModelFile(file);

      if (sequence !== importSequenceRef.current) {
        disposeObject3D(nextModel.object);
        return;
      }

      activeModelRef.current = nextModel;
      setInputs(newInputs()); setHistoricalReview(null); setOrigin('import');
      setImportedModel((current) => {
        if (current) {
          window.setTimeout(() => disposeObject3D(current.object), 0);
        }
        return nextModel;
      });
      setImportStatus("ready");
    } catch (error) {
      if (sequence !== importSequenceRef.current) {
        return;
      }

      setImportError(error instanceof Error ? error.message : "The model could not be imported.");
      setImportStatus(activeModelRef.current ? 'ready' : 'error');
    }
  }

  return (
    <ModelProjectContext.Provider
      value={{ importedModel, placementError, analysis, retryAnalysis: () => setAnalysisAttempt(n => n + 1), importStatus, importError, openModelPicker, clearImportedModel, updateTransform, finishTransform, undoTransform: () => historyStep(false), redoTransform: () => historyStep(true), canUndo: history.past.length > 0, canRedo: history.future.length > 0, inputs, setInputs, historicalReview, setHistoricalReview, origin, replaceProject, activeTool, setActiveTool, uniformScale, setUniformScale }}
    >
      <input
        ref={inputRef}
        className="model-file-input"
        type="file"
        accept={modelFileAccept}
        onChange={handleFileChange}
        aria-label="Choose an STL or 3MF model"
      />
      {children}
    </ModelProjectContext.Provider>
  );
}

export function useModelProject() {
  const context = useContext(ModelProjectContext);

  if (!context) {
    throw new Error("useModelProject must be used inside ModelProjectProvider.");
  }

  return context;
}

export function useProjectInput<K extends keyof ProjectInputs>(key: K): [ProjectInputs[K], Dispatch<SetStateAction<ProjectInputs[K]>>] {
  const { inputs, setInputs } = useModelProject();
  return [inputs[key], value => setInputs(current => ({ ...current, [key]: typeof value === 'function' ? (value as (previous: ProjectInputs[K]) => ProjectInputs[K])(current[key]) : value }))];
}
