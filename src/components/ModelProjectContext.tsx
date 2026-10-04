import { createContext, useContext, useEffect, useRef, useState, type ChangeEvent, type ReactNode, type Dispatch, type SetStateAction } from "react";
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

type ModelImportStatus = "idle" | "loading" | "ready" | "error";

type ModelProjectContextValue = {
  importedModel: ImportedModel | null;
  importStatus: ModelImportStatus;
  importError: string | null;
  openModelPicker: () => void;
  clearImportedModel: () => void;
  updateTransform: (transform: ModelTransform) => void;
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

  function updateTransform(transform: ModelTransform) {
    const model = activeModelRef.current;
    if (!model) return;
    const next = applyModelTransform(model, transform);
    activeModelRef.current = next;
    setImportedModel(next);
    setInputs(current => ({ ...current, orientationConfirmed: false }));
  }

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
      value={{ importedModel, importStatus, importError, openModelPicker, clearImportedModel, updateTransform, inputs, setInputs, historicalReview, setHistoricalReview, origin, replaceProject, activeTool, setActiveTool, uniformScale, setUniformScale }}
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
