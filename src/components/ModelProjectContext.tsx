import { createContext, useContext, useEffect, useRef, useState, type ChangeEvent, type ReactNode } from "react";
import {
  disposeObject3D,
  importModelFile,
  modelFileAccept,
  type ImportedModel,
  type ModelTransform
} from "../lib/modelImport";
import { applyModelTransform } from '../lib/modelTransform';

type ModelImportStatus = "idle" | "loading" | "ready" | "error";

type ModelProjectContextValue = {
  importedModel: ImportedModel | null;
  importStatus: ModelImportStatus;
  importError: string | null;
  openModelPicker: () => void;
  clearImportedModel: () => void;
  updateTransform: (transform: ModelTransform) => void;
};

const ModelProjectContext = createContext<ModelProjectContextValue | null>(null);

export function ModelProjectProvider({ children }: { children: ReactNode }) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const activeModelRef = useRef<ImportedModel | null>(null);
  const importSequenceRef = useRef(0);
  const [importedModel, setImportedModel] = useState<ImportedModel | null>(null);
  const [importStatus, setImportStatus] = useState<ModelImportStatus>("idle");
  const [importError, setImportError] = useState<string | null>(null);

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
  }

  function clearImportedModel() {
    importSequenceRef.current += 1;
    setImportedModel((current) => {
      if (current) {
        window.setTimeout(() => disposeObject3D(current.object), 0);
      }
      return null;
    });
    setImportStatus("idle");
    setImportError(null);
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
      setImportStatus("error");
    }
  }

  return (
    <ModelProjectContext.Provider
      value={{ importedModel, importStatus, importError, openModelPicker, clearImportedModel, updateTransform }}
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
