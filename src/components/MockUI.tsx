import { createContext, useContext, useMemo, useState, type ReactNode } from "react";
import { CheckCircle2, Info, X } from "lucide-react";

type ToastTone = "info" | "ok" | "warn";

type Toast = {
  id: number;
  message: string;
  tone: ToastTone;
};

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

type OptimizationChange = {
  setting: string;
  value: string;
  reason: string;
};

type OptimizationOverlayState = {
  items: OptimizationChange[];
  onComplete?: () => void;
};

type MockUIContextValue = {
  showToast: (message: string, tone?: ToastTone) => void;
  openModal: (modal: { title: string; body: ReactNode; actions?: ModalAction[] }) => void;
  closeModal: () => void;
  confirm: (title: string, body: ReactNode, onConfirm?: () => void) => void;
  showOptimizationComplete: (items: OptimizationChange[], onComplete?: () => void) => void;
};

const MockUIContext = createContext<MockUIContextValue | null>(null);

let toastId = 0;

export function MockUIProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [modal, setModal] = useState<ModalState | null>(null);
  const [optimizationOverlay, setOptimizationOverlay] = useState<OptimizationOverlayState | null>(null);

  function closeModal() {
    setModal(null);
  }

  function showToast(message: string, tone: ToastTone = "info") {
    const id = ++toastId;
    setToasts((current) => [...current.slice(-3), { id, message, tone }]);
    window.setTimeout(() => {
      setToasts((current) => current.filter((toast) => toast.id !== id));
    }, 3200);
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

  function showOptimizationComplete(items: OptimizationChange[], onComplete?: () => void) {
    setOptimizationOverlay({ items, onComplete });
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
      <ToastViewport toasts={toasts} onDismiss={(id) => setToasts((current) => current.filter((toast) => toast.id !== id))} />
      {modal ? <MockModal modal={modal} onClose={closeModal} /> : null}
      {optimizationOverlay ? (
        <OptimizationCompleteOverlay
          items={optimizationOverlay.items}
          onClose={() => setOptimizationOverlay(null)}
          onComplete={(message) => {
            showToast(message, "info");
            optimizationOverlay.onComplete?.();
            setOptimizationOverlay(null);
          }}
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

function ToastViewport({ toasts, onDismiss }: { toasts: Toast[]; onDismiss: (id: number) => void }) {
  return (
    <div className="toast-viewport" aria-live="polite" aria-atomic="true">
      {toasts.map((toast) => (
        <button className={`mock-toast mock-toast--${toast.tone}`} type="button" key={toast.id} onClick={() => onDismiss(toast.id)}>
          {toast.tone === "ok" ? <CheckCircle2 size={15} /> : <Info size={15} />}
          <span>{toast.message}</span>
        </button>
      ))}
    </div>
  );
}

function MockModal({ modal, onClose }: { modal: ModalState; onClose: () => void }) {
  return (
    <div className="mock-modal-backdrop" role="presentation" onMouseDown={onClose}>
      <section className="mock-modal" role="dialog" aria-modal="true" aria-labelledby="mock-modal-title" onMouseDown={(event) => event.stopPropagation()}>
        <header className="mock-modal__header">
          <h2 id="mock-modal-title">{modal.title}</h2>
          <button type="button" aria-label="Close dialog" onClick={onClose}>
            <X size={16} />
          </button>
        </header>
        <div className="mock-modal__body">{modal.body}</div>
        <footer className="mock-modal__actions">
          {modal.actions.map((action) => (
            <button
              className={`mock-modal__button mock-modal__button--${action.tone ?? "default"}`}
              type="button"
              key={action.label}
              onClick={action.onClick ?? onClose}
            >
              {action.label}
            </button>
          ))}
        </footer>
      </section>
    </div>
  );
}

function OptimizationCompleteOverlay({
  items,
  onClose,
  onComplete
}: {
  items: OptimizationChange[];
  onClose: () => void;
  onComplete: (message: string) => void;
}) {
  const [stage, setStage] = useState<"idle" | "saving" | "launching" | "closing">("idle");

  function completeAndClose(nextStage: "saving" | "launching", message: string) {
    if (stage !== "idle") {
      return;
    }

    setStage(nextStage);
    window.setTimeout(() => {
      setStage("closing");
    }, 440);
    window.setTimeout(() => {
      onComplete(message);
      onClose();
    }, 760);
  }

  function handleOpenInOrca() {
    completeAndClose("launching", "Open in Orca is still a mock handoff in Phase 1.");
  }

  function handleSave3mf() {
    completeAndClose("saving", "Mock 3MF save is not implemented in Phase 1.");
  }

  const isLaunching = stage === "launching" || stage === "saving";
  const isClosing = stage === "closing";

  return (
    <div className={`optimization-overlay ${isLaunching ? "is-launching" : ""} ${isClosing ? "is-closing" : ""}`} role="presentation">
      <section className="optimization-overlay__panel" role="dialog" aria-modal="true" aria-labelledby="optimization-overlay-title">
        <header className="optimization-overlay__header">
          <div className="optimization-overlay__mark" aria-hidden="true">
            <CheckCircle2 size={22} />
          </div>
          <div>
            <h2 id="optimization-overlay-title">Optimization complete</h2>
          </div>
        </header>

        <div className="optimization-overlay__body">
          <div className="optimization-overlay__list">
            {items.map((item) => (
              <article className="optimization-overlay__row" key={item.setting}>
                <div className="optimization-overlay__row-label">
                  <strong>{item.setting}</strong>
                  <span>{item.value}</span>
                </div>
                <p>{item.reason}</p>
              </article>
            ))}
          </div>

          <div className="optimization-overlay__footer">
            <button className="optimization-overlay__button optimization-overlay__button--secondary" type="button" onClick={handleSave3mf}>
              {stage === "saving" ? (
                <>
                  <CheckCircle2 size={14} />
                  Saving 3MF...
                </>
              ) : (
                "Save 3MF"
              )}
            </button>
            <button className="optimization-overlay__button" type="button" onClick={handleOpenInOrca}>
              {stage === "idle" ? (
                "Open in Orca"
              ) : (
                <>
                  <CheckCircle2 size={14} />
                  Opening in Orca...
                </>
              )}
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
