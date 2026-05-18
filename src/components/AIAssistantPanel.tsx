import { useEffect, useMemo, useRef, useState } from "react";
import { AlertCircle, Bot, Check, Circle, Loader2, Upload, UserRound } from "lucide-react";
import { optimizationChanges } from "../data/mock";
import { PromptBox } from "./controls";
import { useMockUI } from "./MockUI";

type FlowState =
  | "no-model"
  | "uploading"
  | "upload-complete"
  | "orient"
  | "orientation-transition"
  | "describe"
  | "thinking"
  | "followup"
  | "ready"
  | "optimizing"
  | "optimization-ready";
type Message = { role: "AI" | "You"; text: string };
type RequirementKey = "purpose" | "priority" | "material" | "supports";

const requirementLabels: Record<RequirementKey, string> = {
  purpose: "Print purpose",
  priority: "Main priority",
  material: "Material",
  supports: "Support preference"
};

const followUpQuestions: Record<RequirementKey, { label: string; placeholder: string }> = {
  purpose: {
    label: "Is this part decorative, functional, or both?",
    placeholder: "Example: functional bracket for a desk mount"
  },
  priority: {
    label: "Should I prioritize strength, surface quality, speed, low waste, accuracy, or reliability?",
    placeholder: "Example: strength and accurate holes matter most"
  },
  material: {
    label: "What material are you using?",
    placeholder: "Example: PLA+, PETG, ABS, ASA, TPU"
  },
  supports: {
    label: "Are supports allowed, and are any visible faces sensitive to support marks?",
    placeholder: "Example: supports are okay, but keep the front face clean"
  }
};

const examplePrompt =
  "Example: This is a functional bracket printed in PLA. It needs to hold weight, have accurate holes, and supports are okay if the visible front face stays clean.";

const optimizationPhrases = [
  "Reading print goal",
  "Checking constraints",
  "Balancing strength",
  "Reviewing supports",
  "Estimating reliability",
  "Preparing settings pass"
];

export function AIAssistantPanel() {
  const { showToast, showOptimizationComplete } = useMockUI();
  const [flowState, setFlowState] = useState<FlowState>("no-model");
  const [prompt, setPrompt] = useState("");
  const [modelFile, setModelFile] = useState<string | null>(null);
  const [orientationConfirmed, setOrientationConfirmed] = useState(false);
  const [description, setDescription] = useState("");
  const [answers, setAnswers] = useState<Partial<Record<RequirementKey, string>>>({});
  const [missing, setMissing] = useState<RequirementKey[]>([]);
  const [safeDefaultsAccepted, setSafeDefaultsAccepted] = useState(false);
  const [messages, setMessages] = useState<Message[]>([
    {
      role: "AI",
      text: "Before I can recommend print settings, I need a 3D model to analyze. Upload your STL or 3MF file first, then I will guide the setup."
    }
  ]);
  const processingTimer = useRef<number | null>(null);
  const transitionTimer = useRef<number | null>(null);
  const optimizationPhraseTimer = useRef<number | null>(null);
  const optimizationCompleteTimer = useRef<number | null>(null);
  const [optimizationPhraseIndex, setOptimizationPhraseIndex] = useState(0);
  const mockUploadDurationMs = 1350;
  const mockUploadCompleteDurationMs = 1050;

  useEffect(() => {
    return () => {
      if (processingTimer.current) {
        window.clearTimeout(processingTimer.current);
      }
      if (transitionTimer.current) {
        window.clearTimeout(transitionTimer.current);
      }
      if (optimizationPhraseTimer.current) {
        window.clearInterval(optimizationPhraseTimer.current);
      }
      if (optimizationCompleteTimer.current) {
        window.clearTimeout(optimizationCompleteTimer.current);
      }
    };
  }, []);

  useEffect(() => {
    if (flowState !== "optimizing") {
      if (optimizationPhraseTimer.current) {
        window.clearInterval(optimizationPhraseTimer.current);
        optimizationPhraseTimer.current = null;
      }
      return;
    }

    setOptimizationPhraseIndex(0);
    optimizationPhraseTimer.current = window.setInterval(() => {
      setOptimizationPhraseIndex((current) => (current + 1) % optimizationPhrases.length);
    }, 1500);

    return () => {
      if (optimizationPhraseTimer.current) {
        window.clearInterval(optimizationPhraseTimer.current);
        optimizationPhraseTimer.current = null;
      }
    };
  }, [flowState]);

  const combinedText = useMemo(() => `${description} ${Object.values(answers).join(" ")}`.toLowerCase(), [answers, description]);
  const detected = useMemo(() => analyzeCompleteness(combinedText, safeDefaultsAccepted), [combinedText, safeDefaultsAccepted]);
  const requirements = [
    {
      label: "Model file",
      value: modelFile ?? "Missing",
      state: modelFile ? "complete" : "incomplete"
    },
    {
      label: "Orientation confirmed",
      value: orientationConfirmed ? "Complete" : modelFile ? "Needs confirmation" : "Waiting for model",
      state: orientationConfirmed ? "complete" : modelFile ? "needs" : "incomplete"
    },
    ...(["purpose", "priority", "material", "supports"] as RequirementKey[]).map((key) => ({
      label: requirementLabels[key],
      value: detected[key] ? "Complete" : missing.includes(key) ? "Needs answer" : "Missing",
      state: detected[key] ? "complete" : missing.includes(key) ? "needs" : "incomplete"
    }))
  ];

  function appendMessage(message: Message) {
    setMessages((current) => [...current, message]);
  }

  function resetMessages(message: Message) {
    setMessages([message]);
  }

  function advanceWorkflow(completedStep: number, activeStep: number) {
    window.dispatchEvent(
      new CustomEvent("autoslicer:workflow-progress", {
        detail: { completedStep, activeStep }
      })
    );
  }

  function handleMockUpload() {
    const fileName = "bracket-arm-v04.stl";
    setModelFile(fileName);
    setFlowState("uploading");
    resetMessages({
      role: "AI",
      text: `Uploading mock model: ${fileName}.`
    });
    showToast("Mock model uploaded. No file was parsed.", "ok");

    if (transitionTimer.current) {
      window.clearTimeout(transitionTimer.current);
    }

    transitionTimer.current = window.setTimeout(() => {
      advanceWorkflow(0, 1);
      setFlowState("upload-complete");
      resetMessages({
        role: "AI",
        text: `Your mock model is loaded: ${fileName}.`
      });
      transitionTimer.current = window.setTimeout(() => {
        setFlowState("orient");
        resetMessages({
          role: "AI",
          text: `Your mock model is loaded: ${fileName}. Now orient it in the viewer before describing the print.`
        });
      }, mockUploadCompleteDurationMs);
    }, mockUploadDurationMs);
  }

  function handleOrientationDone() {
    setOrientationConfirmed(true);
    advanceWorkflow(1, 2);
    setFlowState("orientation-transition");
    resetMessages({
      role: "AI",
      text: "Orientation saved. I am preparing the print-goal questions."
    });

    if (transitionTimer.current) {
      window.clearTimeout(transitionTimer.current);
    }

    transitionTimer.current = window.setTimeout(() => {
      setFlowState("describe");
      resetMessages({
        role: "AI",
        text: "Orientation confirmed. Tell me what this part is for and what matters most so I can check whether I have enough information."
      });
    }, 900);
  }

  function handlePromptSubmit() {
    const text = prompt.trim();

    if (!text) {
      return;
    }

    if (flowState === "optimizing") {
      setPrompt("");
      showToast("Mock optimization is already in progress.", "info");
      return;
    }

    if (!modelFile) {
      appendMessage({ role: "AI", text: "Upload a model first so I know what print we are optimizing." });
      showToast("Upload a model first.", "warn");
      return;
    }

    if (!orientationConfirmed) {
      appendMessage({ role: "AI", text: "Confirm the model orientation first, then describe the print." });
      showToast("Confirm model orientation first.", "warn");
      return;
    }

    if (flowState === "followup") {
      const nextAnswers = { ...answers };
      const unanswered = missing.find((key) => !nextAnswers[key]);

      if (unanswered) {
        nextAnswers[unanswered] = text;
        setAnswers(nextAnswers);
      }

      appendMessage({ role: "You", text });
      setPrompt("");
      processInformation(description, nextAnswers, false);
      return;
    }

    setDescription(text);
    setMissing([]);
    setAnswers({});
    setSafeDefaultsAccepted(false);
    appendMessage({ role: "You", text });
    setPrompt("");
    processInformation(text, {}, false);
  }

  function processInformation(nextDescription: string, nextAnswers: Partial<Record<RequirementKey, string>>, useDefaults: boolean) {
    if (processingTimer.current) {
      window.clearTimeout(processingTimer.current);
    }

    setFlowState("thinking");
    processingTimer.current = window.setTimeout(() => {
      const result = analyzeCompleteness(`${nextDescription} ${Object.values(nextAnswers).join(" ")}`.toLowerCase(), useDefaults);
      const nextMissing = (["purpose", "priority", "material", "supports"] as RequirementKey[]).filter((key) => !result[key]);

      if (nextMissing.length > 0 && !useDefaults) {
        setMissing(nextMissing);
        setFlowState("followup");
        resetMessages({
          role: "AI",
          text: `I need a little more information before I can optimize the settings. ${nextMissing
            .map((key) => requirementLabels[key].toLowerCase())
            .join(", ")} still need details.`
        });
        return;
      }

      setMissing([]);
      setSafeDefaultsAccepted(useDefaults);
      advanceWorkflow(2, 3);
      setFlowState("ready");
      resetMessages({
        role: "AI",
        text: useDefaults
          ? "I will use safe beginner-friendly defaults for the missing details. I have enough information to start the settings pass."
          : "I have enough information to start the settings pass."
      });
    }, 1100);
  }

  function useSafeDefaults() {
    setSafeDefaultsAccepted(true);
    processInformation(description || "functional print with balanced reliability defaults", answers, true);
  }

  function beginOptimization() {
    setFlowState("optimizing");
    setMessages([]);
    setPrompt("");
    showToast("Mock optimization is preparing a result summary.", "info");

    if (optimizationCompleteTimer.current) {
      window.clearTimeout(optimizationCompleteTimer.current);
    }

    optimizationCompleteTimer.current = window.setTimeout(() => {
      setFlowState("optimization-ready");
      showOptimizationComplete(optimizationChanges);
    }, 3900);
  }

  const nextMissingQuestion = missing.find((key) => !answers[key]);

  return (
    <aside className="ai-panel">
      <div className="ai-panel__top">
        <div className="ai-orb">
          <Bot size={28} />
        </div>
        <div>
          <h1>AutoSlicer AI</h1>
          <p className="ai-model-label">MockProvider Standard</p>
        </div>
      </div>

      <div className="ai-panel__scroll">
        <section className="ai-flow-card">
          <StepHeader flowState={flowState} />
          <StepBody
            flowState={flowState}
            nextMissingQuestion={nextMissingQuestion}
            onUpload={handleMockUpload}
            onOrientationDone={handleOrientationDone}
            onReview={() => handlePromptSubmit()}
            onUseDefaults={useSafeDefaults}
            onBeginOptimization={beginOptimization}
            optimizationPhrase={optimizationPhrases[optimizationPhraseIndex]}
            optimizationPhraseIndex={optimizationPhraseIndex}
          />
        </section>

        {orientationConfirmed ? (
          <section className="ai-flow-card ai-flow-card--checklist">
            <h2>Required information</h2>
            <div className="ai-setup-checklist">
              {requirements.map((item) => (
                <div className={`ai-requirement ai-requirement--${item.state}`} key={item.label}>
                  <span>
                    {item.state === "complete" ? <Check size={12} /> : item.state === "needs" ? <AlertCircle size={12} /> : <Circle size={8} />}
                  </span>
                  <div>
                    <strong>{item.label}</strong>
                    <small>{item.value}</small>
                  </div>
                </div>
              ))}
            </div>
          </section>
        ) : null}

        {messages.length > 0 ? (
          <section className="ai-message-list" aria-label="Mock AI setup conversation">
            {messages.map((message, index) => (
              <article className={`ai-message ai-message--${message.role === "AI" ? "ai" : "user"}`} key={`${message.role}-${index}`}>
                <div className="ai-message__avatar" aria-hidden="true">
                  {message.role === "AI" ? <Bot size={14} /> : <UserRound size={14} />}
                </div>
                <div className="ai-message__bubble">
                  <strong>{message.role === "AI" ? "AutoSlicer" : "You"}</strong>
                  <p>{message.text}</p>
                </div>
              </article>
            ))}
          </section>
        ) : null}
      </div>

      <div className="ai-panel__prompt">
        <PromptBox
          value={prompt}
          onChange={setPrompt}
          onSubmit={handlePromptSubmit}
          placeholder={
            flowState === "optimizing"
              ? "Mock optimization is running..."
              : flowState === "followup" && nextMissingQuestion
                ? followUpQuestions[nextMissingQuestion].placeholder
                : examplePrompt
          }
          onAttach={() => showToast("Mock attachment picker is not implemented in Phase 1.", "info")}
        />
      </div>
    </aside>
  );
}

function StepHeader({ flowState }: { flowState: FlowState }) {
  const stepCopy: Record<FlowState, { title: string; eyebrow: string }> = {
    "no-model": { eyebrow: "Step 1", title: "Upload a model" },
    uploading: { eyebrow: "Loading", title: "Model upload confirmed" },
    "upload-complete": { eyebrow: "Complete", title: "Model loaded" },
    orient: { eyebrow: "Step 2", title: "Orient the model" },
    "orientation-transition": { eyebrow: "Saved", title: "Orientation confirmed" },
    describe: { eyebrow: "Step 3", title: "Describe your print" },
    thinking: { eyebrow: "Reviewing", title: "Checking your print goal" },
    followup: { eyebrow: "Needs detail", title: "Answer a follow-up" },
    ready: { eyebrow: "Ready", title: "Start optimization" },
    optimizing: { eyebrow: "Optimizing", title: "Preparing setting plan" },
    "optimization-ready": { eyebrow: "Mock ready", title: "Optimization queued" }
  };

  return (
    <header className="ai-step-header">
      <span>{stepCopy[flowState].eyebrow}</span>
      <h2>{stepCopy[flowState].title}</h2>
    </header>
  );
}

function StepBody({
  flowState,
  nextMissingQuestion,
  onUpload,
  onOrientationDone,
  onReview,
  onUseDefaults,
  onBeginOptimization,
  optimizationPhrase,
  optimizationPhraseIndex
}: {
  flowState: FlowState;
  nextMissingQuestion?: RequirementKey;
  onUpload: () => void;
  onOrientationDone: () => void;
  onReview: () => void;
  onUseDefaults: () => void;
  onBeginOptimization: () => void;
  optimizationPhrase: string;
  optimizationPhraseIndex: number;
}) {
  if (flowState === "no-model") {
    return (
      <div className="ai-step-body">
        <p>Before I can recommend print settings, I need a 3D model to analyze. Upload your STL or 3MF file first.</p>
        <button className="ai-primary-action" type="button" onClick={onUpload}>
          <Upload size={14} />
          Upload model
        </button>
      </div>
    );
  }

  if (flowState === "uploading") {
    return (
      <TransitionCard
        title="Model loading"
        text="Reading mock file metadata. Later this progress will map to the actual file size loading state."
        mode="loading"
      />
    );
  }

  if (flowState === "upload-complete") {
    return (
      <TransitionCard
        title="Model loaded"
        text="Upload complete. Moving to orientation."
        mode="complete"
      />
    );
  }

  if (flowState === "orient") {
    return (
      <div className="ai-step-body">
        <p>Your model is loaded. Rotate, move, scale, or place it on a face in the viewer. When it looks how you want it to print, confirm below.</p>
        <button className="ai-primary-action" type="button" onClick={onOrientationDone}>
          I finished orienting the model
        </button>
      </div>
    );
  }

  if (flowState === "orientation-transition") {
    return (
      <TransitionCard
        title="Orientation saved"
        text="I saved the mock orientation state. Next, describe what this print needs to do."
      />
    );
  }

  if (flowState === "describe") {
    return (
      <div className="ai-step-body">
        <p>Tell me what this part is for and what matters most. The more specific you are, the better I can choose settings later.</p>
        <small>
          Include whether it is decorative or functional, material, support preference, fit/tolerances, and whether speed, strength, detail, low waste,
          or reliability matters most.
        </small>
        <button className="ai-primary-action" type="button" onClick={onReview}>
          Review my print goal
        </button>
      </div>
    );
  }

  if (flowState === "thinking") {
    return (
      <div className="ai-thinking-card">
        <Loader2 size={15} />
        <div>
          <strong>Thinking through your print goal...</strong>
          <span>Checking for missing details</span>
        </div>
        <span className="typing-dots" aria-hidden="true">
          <i />
          <i />
          <i />
        </span>
      </div>
    );
  }

  if (flowState === "followup" && nextMissingQuestion) {
    return (
      <div className="ai-step-body">
        <p>I need a little more information before I can optimize the settings.</p>
        <div className="ai-followup-question">
          <strong>{followUpQuestions[nextMissingQuestion].label}</strong>
          <small>Type your answer in the prompt box below.</small>
        </div>
        <div className="ai-secondary-actions">
          <button type="button" onClick={onReview}>Submit answers</button>
          <button type="button" onClick={onUseDefaults}>Skip for now / Use safe defaults</button>
        </div>
      </div>
    );
  }

  if (flowState === "ready") {
    return (
      <div className="ai-step-body">
        <p>I have enough information to start the settings pass.</p>
        <div className="ai-summary-card">
          <span><strong>Model</strong> bracket-arm-v04.stl</span>
          <span><strong>Purpose</strong> Functional / described by user</span>
          <span><strong>Priority</strong> Balanced strength and reliability</span>
          <span><strong>Supports</strong> User preference or safe default</span>
          <span><strong>Orientation</strong> Confirmed by user</span>
          <span><strong>Mode</strong> Balanced / Low warp</span>
        </div>
        <button className="ai-primary-action ai-primary-action--strong" type="button" onClick={onBeginOptimization}>
          Begin Print Setting Optimization
        </button>
      </div>
    );
  }

  if (flowState === "optimizing") {
    return <OptimizationStatus phrase={optimizationPhrase} phraseIndex={optimizationPhraseIndex} />;
  }

  return (
    <div className="ai-step-body">
      <p>Ready for the next mock phase. Real optimization is not implemented yet.</p>
    </div>
  );
}

function OptimizationStatus({ phrase, phraseIndex }: { phrase: string; phraseIndex: number }) {
  return (
    <div className="ai-optimization-status" aria-live="polite">
      <div className="ai-optimization-orbit" aria-hidden="true">
        <span />
        <span />
        <span />
      </div>
      <div className="ai-optimization-copy">
        <strong>Mock optimization in progress</strong>
        <span key={phraseIndex}>{phrase}</span>
      </div>
      <p>No real settings are being changed yet.</p>
    </div>
  );
}

function TransitionCard({ title, text, mode = "complete" }: { title: string; text: string; mode?: "loading" | "complete" }) {
  return (
    <div className={`ai-transition-card ai-transition-card--${mode}`}>
      <span className="ai-transition-card__check">
        {mode === "loading" ? <Loader2 size={14} /> : <Check size={14} />}
      </span>
      <div>
        <strong>{title}</strong>
        <p>{text}</p>
      </div>
      <span className="ai-transition-card__bar" aria-hidden="true" />
    </div>
  );
}

function analyzeCompleteness(text: string, safeDefaults: boolean): Record<RequirementKey, boolean> {
  if (safeDefaults) {
    return { purpose: true, priority: true, material: true, supports: true };
  }

  return {
    purpose: /\b(functional|decorative|bracket|mount|fixture|prototype|part|tool|cover|holder|case|use|hold|fit)\b/.test(text),
    priority: /\b(strength|strong|surface|quality|speed|fast|accuracy|accurate|detail|reliable|reliability|waste|low warp|clean)\b/.test(text),
    material: /\b(pla|pla\+|petg|abs|asa|tpu|nylon|filament|material)\b/.test(text),
    supports: /\b(support|supports|overhang|marks|no support|avoid support|allowed)\b/.test(text)
  };
}
