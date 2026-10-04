import { createContext, useContext, useMemo, useState, useEffect, type ReactNode } from "react";
import { Modal } from './Modal';
import { CheckCircle2, X } from "lucide-react";
import { useProjectExport } from './ProjectExportContext';
import { RecommendationReview } from './RecommendationReview';

type ModalAction = {
  label: string;
  tone?: "default" | "caution" | "danger";
  onClick?: () => void;
};

type ModalState = {
  title: string;
  body: ReactNode;
  actions: ModalAction[];
};

type OptimizationOverlayState = {
  onComplete?: () => void;
};

type MockUIContextValue = {
  showToast: (message: string, tone?: "info" | "ok" | "warn") => void;
  openModal: (modal: { title: string; body: ReactNode; actions?: ModalAction[] }) => void;
  closeModal: () => void;
  confirm: (title: string, body: ReactNode, onConfirm?: () => void) => void;
  showOptimizationComplete: (onComplete?: () => void) => void;
};

const MockUIContext = createContext<MockUIContextValue | null>(null);

let toastId = 0;

export function MockUIProvider({ children }: { children: ReactNode }) {
  const [modal, setModal] = useState<ModalState | null>(null);
  const [optimizationOverlay, setOptimizationOverlay] = useState<OptimizationOverlayState | null>(null);
  const [toast, setToast] = useState<{ id: number; message: string; tone: string } | null>(null);
  useEffect(() => { if (!toast) return; const timer = window.setTimeout(() => setToast(null), 6500); return () => window.clearTimeout(timer); }, [toast]);

  function closeModal() {
    setModal(null);
  }

  function showToast(message: string, tone: "info" | "ok" | "warn" = "info") {
    setToast({ id: ++toastId, message, tone });
  }

  function openModal(nextModal: { title: string; body: ReactNode; actions?: ModalAction[] }) {
    setModal({
      title: nextModal.title,
      body: nextModal.body,
      actions: nextModal.actions ?? [{ label: "Close", onClick: closeModal }]
    });
  }

  function confirm(title: string, body: ReactNode, onConfirm?: () => void) {
    setModal({
      title,
      body,
      actions: [
        { label: "Cancel", onClick: closeModal },
        {
          label: "Confirm",
          tone: "caution",
          onClick: () => {
            onConfirm?.();
            closeModal();
          }
        }
      ]
    });
  }

  function showOptimizationComplete(onComplete?: () => void) {
    setOptimizationOverlay({ onComplete });
  }

  const value = useMemo(
    () => ({
      showToast,
      openModal,
      closeModal,
      confirm,
      showOptimizationComplete
    }),
    []
  );

  return (
    <MockUIContext.Provider value={value}>
      {children}
      {toast && <div className={`app-notice app-notice--${toast.tone}`} role={toast.tone === 'warn' ? 'alert' : 'status'}>{toast.message}<button aria-label="Dismiss notification" onClick={() => setToast(null)}><X size={14}/></button></div>}
      {modal ? <MockModal modal={modal} onClose={closeModal} /> : null}
      {optimizationOverlay ? (
        <OptimizationCompleteOverlay
          onClose={() => setOptimizationOverlay(null)}
          onComplete={optimizationOverlay.onComplete}
        />
      ) : null}
    </MockUIContext.Provider>
  );
}

export function useMockUI() {
  const value = useContext(MockUIContext);

  if (!value) {
    throw new Error("useMockUI must be used inside MockUIProvider");
  }

  return value;
}

function MockModal({ modal, onClose }: { modal: ModalState; onClose: () => void }) {
  const footerActions = modal.actions.filter((action) => action.label !== "Close");

  return (
    <Modal label={modal.title} onClose={onClose}>
      <section className="mock-modal" aria-labelledby="mock-modal-title" onMouseDown={(event) => event.stopPropagation()}>
        <header className="mock-modal__header">
          <h2 id="mock-modal-title">{modal.title}</h2>
          <button type="button" aria-label="Close dialog" onClick={onClose}>
            <X size={16} />
          </button>
        </header>
        <div className="mock-modal__body">{modal.body}</div>
        {footerActions.length > 0 ? (
          <footer className="mock-modal__actions">
            {footerActions.map((action) => (
              <button
                className={`mock-modal__button mock-modal__button--${action.tone ?? "default"}`}
                type="button"
                key={action.label}
                onClick={() => { action.onClick?.(); onClose(); }}
              >
                {action.label}
              </button>
            ))}
          </footer>
        ) : null}
      </section>
    </Modal>
  );
}

function OptimizationCompleteOverlay({
  onClose,
  onComplete
}: {
  onClose: () => void;
  onComplete?: () => void;
}) {
  const { openExport } = useProjectExport();

  return (
    <Modal label="Offline recommendation review" onClose={onClose}>
      <section className="optimization-overlay__panel" aria-labelledby="optimization-overlay-title">
        <header className="optimization-overlay__header">
          <div className="optimization-overlay__mark" aria-hidden="true">
            <CheckCircle2 size={22} />
          </div>
          <div>
            <h2 id="optimization-overlay-title">Offline mock validation review</h2>
          </div>
        </header>

        <div className="optimization-overlay__body">
          <RecommendationReview/>
        </div>
        <footer className="optimization-overlay__footer">
          <button className="optimization-overlay__button optimization-overlay__button--secondary" type="button" onClick={onClose}>Close preview</button>
          <button className="optimization-overlay__button" type="button" onClick={() => { onClose(); openExport(onComplete); }}>Export 3MF…</button>
        </footer>
      </section>
    </Modal>
  );
}
