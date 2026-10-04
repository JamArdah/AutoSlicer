import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import {
  AlertCircle,
  Bot,
  Check,
  ChevronRight,
  Circle,
  Gauge,
  Loader2,
  Lock,
  Sparkles,
  Trash2,
  Upload,
  UserRound,
  X
} from "lucide-react";
import { optimizationChanges } from "../data/mock";
import { AutoSlicerLogo } from "./AutoSlicerLogo";
import { PromptBox } from "./controls";
import { useModelProject } from "./ModelProjectContext";
import { useMockUI } from "./MockUI";

type FlowState =
  | "no-model"
  | "uploading"
  | "upload-complete"
  | "orient"
  | "orientation-saving"
  | "orientation-saved"
  | "describe"
  | "thinking"
  | "followup"
  | "ready"
  | "optimizing"
  | "optimization-complete"
  | "optimization-ready"
  | "sent-to-orca";
type Message = { role: "AI" | "You"; text: string };
type RequirementKey = "purpose" | "priority" | "material" | "supports";
type AIPassType = "Standard Optimization" | "Deep Pass" | "Premium Deep Pass";
type ContextChipTone = "preset" | "pass" | "override";
type RequirementDisplayItem = {
  label: string;
  value: string;
  state: "complete" | "needs" | "incomplete";
};

type ContextChip = {
  id: string;
  label: string;
  tone: ContextChipTone;
  removable: boolean;
};

type OptimizationPreset = {
  label: string;
  prompt: string;
};

const requirementLabels: Record<RequirementKey, string> = {
  purpose: "Print purpose",
  priority: "Main priority",
  material: "Material",
  supports: "Support preference"
};

const followUpQuestions: Record<RequirementKey, { label: string; placeholder: string }> = {
  purpose: {
    label: "Is this part decorative, functional, or both?",
    placeholder: "Functional desk bracket"
  },
  priority: {
    label: "Should I prioritize strength, surface quality, speed, low waste, accuracy, or reliability?",
    placeholder: "Strength and accuracy"
  },
  material: {
    label: "What material are you using?",
    placeholder: "PLA or PETG"
  },
  supports: {
    label: "Are supports allowed, and are any visible faces sensitive to support marks?",
    placeholder: "Supports okay, front face clean"
  }
};

const examplePrompt =
  "Describe the part and key details.";

const describeMainInstruction =
  "Tell me what this part is for and what matters most. The more specific you are, the better I can choose settings later.";

const describeHelperInstruction =
  "Include whether it is decorative or functional, material, support preference, fit/tolerances, and whether speed, strength, detail, low waste, or reliability matters most.";

const typewriterSpeedMs = 12;
const describeTypewriterSpeedMs = 14;
const typedTextCache = new Set<string>();

const optimizationPhrases = [
  "Reading print goal",
  "Checking constraints",
  "Balancing strength",
  "Reviewing supports",
  "Estimating reliability",
  "Preparing settings pass"
];

const defaultOptimizationPresets: OptimizationPreset[] = [
  {
    label: "Max Detail",
    prompt: "Prioritize fine detail and crisp small features, even if the print takes longer."
  },
  {
    label: "Max Strength",
    prompt: "Prioritize strength and durability for a functional part that may carry load."
  },
  {
    label: "Low Waste",
    prompt: "Reduce material waste and avoid unnecessary supports while keeping the print reliable."
  },
  {
    label: "Fast Print",
    prompt: "Prioritize shorter print time while keeping the result dependable."
  },
  {
    label: "Clean Surface",
    prompt: "Prioritize the best visible surface finish and reduce marks on important faces."
  },
  {
    label: "Accurate Fit",
    prompt: "Prioritize dimensional accuracy and tight fit with other parts."
  },
  {
    label: "Low Risk",
    prompt: "Prioritize reliability and reduce the chance of print failure."
  },
  {
    label: "Less Support",
    prompt: "Minimize support material and support marks where possible."
  },
  {
    label: "Low Warp",
    prompt: "Prioritize bed adhesion and low warp for a more stable print."
  },
  {
    label: "Clean Holes",
    prompt: "Prioritize accurate holes, clean internal edges, and easy part assembly."
  }
];

const aiPassOptions: { label: AIPassType; helper: string; placeholder?: boolean }[] = [
  { label: "Standard Optimization", helper: "Best for most prints" },
  { label: "Deep Pass", helper: "More detailed, uses more credits" },
  { label: "Premium Deep Pass", helper: "Highest detail, placeholder only", placeholder: true }
];

const builtInManualOverrides = ["Ironing: Disabled", "Infill Density: 25%"];

export function AIAssistantPanel() {
  const { showToast, openModal, closeModal, confirm, showOptimizationComplete } = useMockUI();
  const { importedModel, importStatus, importError, openModelPicker, clearImportedModel } = useModelProject();
  const [flowState, setFlowState] = useState<FlowState>("no-model");
  const [prompt, setPrompt] = useState("");
  const [modelFile, setModelFile] = useState<string | null>(null);
  const [orientationConfirmed, setOrientationConfirmed] = useState(false);
  const [description, setDescription] = useState("");
  const [answers, setAnswers] = useState<Partial<Record<RequirementKey, string>>>({});
  const [missing, setMissing] = useState<RequirementKey[]>([]);
  const [safeDefaultsAccepted, setSafeDefaultsAccepted] = useState(false);
  const [showRequiredInfo, setShowRequiredInfo] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [isReplyMode, setIsReplyMode] = useState(false);
  const processingTimer = useRef<number | null>(null);
  const transitionTimer = useRef<number | null>(null);
  const optimizationPhraseTimer = useRef<number | null>(null);
  const optimizationCompleteTimer = useRef<number | null>(null);
  const [optimizationPhraseIndex, setOptimizationPhraseIndex] = useState(0);
  const [optimizationRunId, setOptimizationRunId] = useState(0);
  const [plusMenuOpen, setPlusMenuOpen] = useState(false);
  const [activePlusPanel, setActivePlusPanel] = useState<PlusMenuPanel>("presets");
  const [optimizationPresets, setOptimizationPresets] = useState<OptimizationPreset[]>(defaultOptimizationPresets);
  const [selectedPresets, setSelectedPresets] = useState<string[]>([]);
  const [deletePresetMode, setDeletePresetMode] = useState(false);
  const [aiPassType, setAiPassType] = useState<AIPassType>("Standard Optimization");
  const [manualOverrideChips, setManualOverrideChips] = useState<string[]>([]);
  const promptAreaRef = useRef<HTMLDivElement | null>(null);
  const optimizationOverlayShownRef = useRef(false);
  const handledModelIdRef = useRef<string | null>(null);
  const mockUploadCompleteDurationMs = 1050;
  const mockOrientationSaveDurationMs = 1120;
  const mockOrientationSavedDurationMs = 950;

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
    if (importStatus !== "loading") {
      return;
    }

    if (transitionTimer.current) {
      window.clearTimeout(transitionTimer.current);
    }

    setFlowState("uploading");
    setModelFile(null);
    setOrientationConfirmed(false);
    setDescription("");
    setAnswers({});
    setMissing([]);
    setSafeDefaultsAccepted(false);
    setShowRequiredInfo(false);
    setMessages([]);
    setIsReplyMode(false);
    resetWorkflow();
  }, [importStatus]);

  useEffect(() => {
    if (!importedModel || handledModelIdRef.current === importedModel.id) {
      return;
    }

    handledModelIdRef.current = importedModel.id;
    setModelFile(importedModel.fileName);
    setFlowState("upload-complete");
    clearAssistantMessages();
    advanceWorkflow(0, 1);
    showToast(
      `${importedModel.fileName} loaded locally · ${importedModel.triangleCount.toLocaleString()} triangles`,
      importedModel.warnings.length > 0 ? "warn" : "ok"
    );

    if (transitionTimer.current) {
      window.clearTimeout(transitionTimer.current);
    }

    transitionTimer.current = window.setTimeout(() => {
      setFlowState("orient");
      clearAssistantMessages();
    }, mockUploadCompleteDurationMs);
  }, [importedModel]);

  useEffect(() => {
    if (importStatus !== "error" || !importError) {
      return;
    }

    setModelFile(importedModel?.fileName ?? null);
    setFlowState(importedModel ? "orient" : "no-model");
    showToast(importError, "warn");
  }, [importError, importStatus]);

  useEffect(() => {
    if (importedModel || importStatus !== "idle" || !handledModelIdRef.current) {
      return;
    }

    handledModelIdRef.current = null;
    setFlowState("no-model");
    setModelFile(null);
    setOrientationConfirmed(false);
    setDescription("");
    setAnswers({});
    setMissing([]);
    setSafeDefaultsAccepted(false);
    setShowRequiredInfo(false);
    setMessages([]);
    setIsReplyMode(false);
    resetWorkflow();
    showToast("Model removed. Choose another STL or 3MF file when ready.", "ok");
  }, [importStatus, importedModel]);

  useEffect(() => {
    if (!plusMenuOpen) {
      return;
    }

    function handlePointerDown(event: PointerEvent) {
      const target = event.target as Element;

      if (target.closest(".mock-modal-backdrop")) {
        return;
      }

      if (!promptAreaRef.current?.contains(target)) {
        setPlusMenuOpen(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setPlusMenuOpen(false);
      }
    }

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [plusMenuOpen]);

  useEffect(() => {
    if (flowState !== "optimizing") {
      if (optimizationPhraseTimer.current) {
        window.clearInterval(optimizationPhraseTimer.current);
        optimizationPhraseTimer.current = null;
      }
      return;
    }

    setOptimizationPhraseIndex(0);
    optimizationOverlayShownRef.current = false;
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
  const requirements: RequirementDisplayItem[] = [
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
    ...(["purpose", "priority", "material", "supports"] as RequirementKey[]).map<RequirementDisplayItem>((key) => ({
      label: requirementLabels[key],
      value: detected[key] ? "Complete" : missing.includes(key) ? "Needs answer" : "Missing",
      state: detected[key] ? "complete" : missing.includes(key) ? "needs" : "incomplete"
    }))
  ];

  function appendMessage(message: Message) {
    setMessages((current) => [...current, message]);
  }

  function clearAssistantMessages() {
    setMessages((current) => current.filter((message) => message.role === "You"));
  }

  function advanceWorkflow(completedStep: number, activeStep: number) {
    window.dispatchEvent(
      new CustomEvent("autoslicer:workflow-progress", {
        detail: { completedStep, activeStep }
      })
    );
  }

  function resetWorkflow() {
    window.dispatchEvent(new CustomEvent("autoslicer:workflow-progress", { detail: { reset: true } }));
  }

  function handleOrcaHandoffComplete() {
    setFlowState("sent-to-orca");
    advanceWorkflow(5, 5);
  }

  function handleOpenModelPicker() {
    openModelPicker();
  }

  function handleOrientationDone() {
    setShowRequiredInfo(false);
    setFlowState("orientation-saving");
    setIsReplyMode(false);
    clearAssistantMessages();

    if (transitionTimer.current) {
      window.clearTimeout(transitionTimer.current);
    }

    transitionTimer.current = window.setTimeout(() => {
      setFlowState("orientation-saved");
      setOrientationConfirmed(true);
      advanceWorkflow(1, 2);
      clearAssistantMessages();

      transitionTimer.current = window.setTimeout(() => {
        setFlowState("describe");
        setMessages([]);
      }, mockOrientationSavedDurationMs);
    }, mockOrientationSaveDurationMs);
  }

  function handlePromptSubmit() {
    const text = prompt.trim();

    if (!text) {
      return;
    }

    submitPromptText(text);
  }

  function submitPromptText(text: string) {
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

    if (flowState === "describe" && !showRequiredInfo) {
      showToast("Wait for the setup instructions to finish.", "info");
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
      setIsReplyMode(true);
      processInformation(description, nextAnswers, false);
      return;
    }

    setIsReplyMode(false);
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
        setIsReplyMode(true);
        setFlowState("followup");
        clearAssistantMessages();
        return;
      }

      setMissing([]);
      setIsReplyMode(false);
      setSafeDefaultsAccepted(useDefaults);
      advanceWorkflow(2, 3);
      setFlowState("ready");
      setMessages([]);
    }, 1100);
  }

  function useSafeDefaults() {
    setIsReplyMode(false);
    setSafeDefaultsAccepted(true);
    processInformation(description || "functional print with balanced reliability defaults", answers, true);
  }

  function beginOptimization() {
    setFlowState("optimizing");
    setShowRequiredInfo(false);
    optimizationOverlayShownRef.current = false;
    setOptimizationRunId((current) => current + 1);
    setMessages([]);
    setPrompt("");
    setIsReplyMode(false);
    showToast("Mock optimization is preparing a result summary.", "info");

    if (optimizationCompleteTimer.current) {
      window.clearTimeout(optimizationCompleteTimer.current);
    }

    optimizationCompleteTimer.current = window.setTimeout(() => {
      setFlowState("optimization-complete");
      advanceWorkflow(3, 4);
    }, 3900);
  }

  function handleOptimizationTransitionComplete() {
    if (optimizationOverlayShownRef.current) {
      return;
    }

    optimizationOverlayShownRef.current = true;
    setFlowState("optimization-ready");
    showOptimizationComplete(optimizationChanges, handleOrcaHandoffComplete);
  }

  function sendAgainToOrca() {
    showOptimizationComplete(optimizationChanges, handleOrcaHandoffComplete);
  }

  function resetProject() {
    if (processingTimer.current) {
      window.clearTimeout(processingTimer.current);
    }
    if (transitionTimer.current) {
      window.clearTimeout(transitionTimer.current);
    }
    if (optimizationCompleteTimer.current) {
      window.clearTimeout(optimizationCompleteTimer.current);
    }

    typedTextCache.clear();
    handledModelIdRef.current = null;
    clearImportedModel();
    setFlowState("no-model");
    setPrompt("");
    setModelFile(null);
    setOrientationConfirmed(false);
    setDescription("");
    setAnswers({});
    setMissing([]);
    setSafeDefaultsAccepted(false);
    setShowRequiredInfo(false);
    setIsReplyMode(false);
    setMessages([]);
    resetWorkflow();
    showToast("Project reset. Ready for another model.", "ok");
  }

  const nextMissingQuestion = missing.find((key) => !answers[key]);
  const shouldShowRequiredInfo = orientationConfirmed && showRequiredInfo && ["describe", "thinking", "followup"].includes(flowState);
  const contextChips: ContextChip[] = [
    ...selectedPresets.map((preset) => ({
      id: `preset:${preset}`,
      label: preset,
      tone: "preset" as const,
      removable: true
    })),
    ...(aiPassType === "Standard Optimization"
      ? []
      : [
          {
            id: `pass:${aiPassType}`,
            label: aiPassType,
            tone: "pass" as const,
            removable: true
          }
        ]),
    ...manualOverrideChips.map((override) => ({
      id: `override:${override}`,
      label: override,
      tone: "override" as const,
      removable: true
    }))
  ];

  function closePlusMenu() {
    setPlusMenuOpen(false);
    setDeletePresetMode(false);
  }

  function selectPreset(preset: OptimizationPreset) {
    if (deletePresetMode) {
      deletePreset(preset.label);
      return;
    }

    setSelectedPresets((current) => (current.includes(preset.label) ? current : [...current, preset.label]));
    setPrompt(preset.prompt);
    closePlusMenu();
    submitPromptText(preset.prompt);
  }

  function deletePreset(label: string) {
    setOptimizationPresets((current) => current.filter((preset) => preset.label !== label));
    setSelectedPresets((current) => current.filter((preset) => preset !== label));
  }

  function saveOptimizationPreset(preset: OptimizationPreset) {
    const normalizedLabel = preset.label.trim();
    const normalizedPrompt = preset.prompt.trim();

    if (!normalizedLabel || !normalizedPrompt) {
      return;
    }

    setOptimizationPresets((current) => [
      ...current.filter((item) => item.label.toLowerCase() !== normalizedLabel.toLowerCase()),
      { label: normalizedLabel, prompt: normalizedPrompt }
    ]);
    closeModal();
    setActivePlusPanel("presets");
    setPlusMenuOpen(true);
  }

  function openAddPresetModal() {
    openModal({
      title: "Add Optimization Preset",
      body: <AddPresetForm onSave={saveOptimizationPreset} />,
      actions: []
    });
  }

  function selectPassType(nextPass: AIPassType) {
    closePlusMenu();

    if (nextPass === "Standard Optimization") {
      setAiPassType(nextPass);
      return;
    }

    const isPremium = nextPass === "Premium Deep Pass";
    confirm(
      `Use ${nextPass}?`,
      <p>
        {nextPass} performs a more detailed setting review and may use more AutoSlicer Credits when real AI is enabled.
        {isPremium ? " Premium Deep Pass is placeholder-only in the MVP." : ""}
      </p>,
      () => setAiPassType(nextPass)
    );
  }

  function removeContextChip(chip: ContextChip) {
    if (chip.tone === "preset") {
      setSelectedPresets((current) => current.filter((preset) => preset !== chip.label));
      return;
    }

    if (chip.tone === "pass") {
      setAiPassType("Standard Optimization");
      return;
    }

    setManualOverrideChips((current) => current.filter((override) => override !== chip.label));
  }

  function openCurrentOverrides() {
    closePlusMenu();
    openModal({
      title: "Current Manual Overrides",
      body: (
        <div className="plus-menu-modal-list">
          {[...builtInManualOverrides, ...manualOverrideChips].map((override) => (
            <span key={override}><strong>{override.split(":")[0]}</strong>{override.split(":").slice(1).join(":").trim()}</span>
          ))}
        </div>
      )
    });
  }

  function saveManualOverride(label: string) {
    setManualOverrideChips((current) => (current.includes(label) ? current : [...current, label]));
    closeModal();
  }

  function openManualOverrideModal() {
    closePlusMenu();
    openModal({
      title: "Add Manual Override",
      body: <ManualOverrideForm onSave={saveManualOverride} />
    });
  }

  return (
    <aside className="ai-panel">
      <div className="ai-panel__top">
        <div className="ai-orb">
          <AutoSlicerLogo size={92} />
        </div>
        <div>
          <h1>AutoSlicer AI</h1>
          <p className="ai-model-label">MockProvider {aiPassType.replace(" Optimization", "")}</p>
        </div>
      </div>

      <div className="ai-panel__scroll">
        <section className={`ai-flow-card ${flowState === "optimization-complete" ? "ai-flow-card--final-review" : ""}`}>
          {flowState === "optimization-complete" ? null : <StepHeader flowState={flowState} />}
          <StepBody
            flowState={flowState}
            nextMissingQuestion={nextMissingQuestion}
            onUpload={handleOpenModelPicker}
            onOrientationDone={handleOrientationDone}
            onReview={() => handlePromptSubmit()}
            onUseDefaults={useSafeDefaults}
            onBeginOptimization={beginOptimization}
            onOptimizationTransitionComplete={handleOptimizationTransitionComplete}
            onSendAgain={sendAgainToOrca}
            onResetProject={resetProject}
            onDescribeIntroComplete={() => setShowRequiredInfo(true)}
            optimizationPhrase={optimizationPhrases[optimizationPhraseIndex]}
            optimizationPhraseIndex={optimizationPhraseIndex}
            optimizationRunId={optimizationRunId}
          />
        </section>

        {shouldShowRequiredInfo ? <RequiredInformationCard requirements={requirements} /> : null}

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

      <div className="ai-panel__prompt" ref={promptAreaRef}>
        {contextChips.length > 0 ? (
          <div className="prompt-context-row" aria-label="Selected prompt context">
            {contextChips.map((chip) => (
              <button
                className={`prompt-context-chip prompt-context-chip--${chip.tone}`}
                type="button"
                key={chip.id}
                onClick={() => removeContextChip(chip)}
                aria-label={`Remove ${chip.label}`}
              >
                <span>{chip.label}</span>
                {chip.removable ? <X size={12} /> : null}
              </button>
            ))}
          </div>
        ) : null}
        {plusMenuOpen ? (
          <PromptPlusMenu
            activePanel={activePlusPanel}
            presets={optimizationPresets}
            selectedPresets={selectedPresets}
            deletePresetMode={deletePresetMode}
            aiPassType={aiPassType}
            onActivePanelChange={setActivePlusPanel}
            onPresetSelect={selectPreset}
            onAddPreset={openAddPresetModal}
            onDeletePresetModeChange={setDeletePresetMode}
            onPassSelect={selectPassType}
            onAddOverride={openManualOverrideModal}
            onViewOverrides={openCurrentOverrides}
          />
        ) : null}
        <PromptBox
          value={prompt}
          onChange={setPrompt}
          onSubmit={handlePromptSubmit}
          placeholder={
            isReplyMode
              ? "Reply to AutoSlicer AI"
              : examplePrompt
          }
          onAttach={() => {
            setActivePlusPanel("presets");
            setPlusMenuOpen((current) => !current);
          }}
        />
      </div>
    </aside>
  );
}

type HeaderFlowState = Exclude<FlowState, "optimization-complete">;
type PlusMenuPanel = "presets" | "pass" | "override";

function PromptPlusMenu({
  activePanel,
  presets,
  selectedPresets,
  deletePresetMode,
  aiPassType,
  onActivePanelChange,
  onPresetSelect,
  onAddPreset,
  onDeletePresetModeChange,
  onPassSelect,
  onAddOverride,
  onViewOverrides
}: {
  activePanel: PlusMenuPanel;
  presets: OptimizationPreset[];
  selectedPresets: string[];
  deletePresetMode: boolean;
  aiPassType: AIPassType;
  onActivePanelChange: (panel: PlusMenuPanel) => void;
  onPresetSelect: (preset: OptimizationPreset) => void;
  onAddPreset: () => void;
  onDeletePresetModeChange: (active: boolean) => void;
  onPassSelect: (passType: AIPassType) => void;
  onAddOverride: () => void;
  onViewOverrides: () => void;
}) {
  return (
    <div className="prompt-plus-menu" role="menu" aria-label="Prompt quick actions">
      <div className="prompt-plus-menu__main">
        <PlusMenuCategory
          icon={<Sparkles size={14} />}
          label="Optimization Presets"
          helper="Choose a print goal"
          active={activePanel === "presets"}
          onSelect={() => onActivePanelChange("presets")}
        />
        <PlusMenuCategory
          icon={<Gauge size={14} />}
          label="AI Pass Type"
          helper="Standard or deeper review"
          active={activePanel === "pass"}
          onSelect={() => onActivePanelChange("pass")}
        />
        <PlusMenuCategory
          icon={<Lock size={14} />}
          label="Manual Override"
          helper="Lock a setting value"
          active={activePanel === "override"}
          onSelect={() => onActivePanelChange("override")}
        />
      </div>
      <div className="prompt-plus-menu__panel">
        {activePanel === "presets" ? (
          <div className={`prompt-plus-menu__presets ${deletePresetMode ? "is-delete-mode" : ""}`}>
            <div className="prompt-plus-menu__grid">
              {presets.map((preset) => (
                <button
                  className={selectedPresets.includes(preset.label) ? "is-selected" : ""}
                  type="button"
                  key={preset.label}
                  role="menuitem"
                  title={deletePresetMode ? `Delete ${preset.label}` : preset.prompt}
                  onClick={() => onPresetSelect(preset)}
                >
                  <span>{preset.label}</span>
                  {deletePresetMode ? <Trash2 className="preset-delete-icon" size={13} /> : selectedPresets.includes(preset.label) ? <Check size={13} /> : null}
                </button>
              ))}
            </div>
            <div className="prompt-plus-menu__preset-actions">
              <button className="is-accent" type="button" role="menuitem" onClick={onAddPreset}>
                Add Preset
              </button>
              <button
                className={`is-accent ${deletePresetMode ? "is-danger-active" : ""}`}
                type="button"
                role="menuitem"
                onClick={() => onDeletePresetModeChange(!deletePresetMode)}
              >
                {deletePresetMode ? "Done" : "Delete Preset"}
              </button>
            </div>
          </div>
        ) : null}

        {activePanel === "pass" ? (
          <div className="prompt-plus-menu__pass">
            <div className="prompt-plus-menu__list">
              {aiPassOptions.map((option) => (
                <button
                  className={aiPassType === option.label ? "is-selected" : ""}
                  type="button"
                  key={option.label}
                  role="menuitem"
                  onClick={() => onPassSelect(option.label)}
                >
                  <span>
                    <strong>{option.label}</strong>
                    <small>{option.helper}</small>
                  </span>
                  {aiPassType === option.label ? <Check size={13} /> : null}
                </button>
              ))}
            </div>
            <div className="prompt-plus-menu__pass-summary" aria-label="Mock AI pass usage">
              <span>
                <small>Credits</small>
                <strong>10,000</strong>
              </span>
              <span>
                <small>Model</small>
                <strong>MockProvider</strong>
              </span>
            </div>
          </div>
        ) : null}

        {activePanel === "override" ? (
          <div className="prompt-plus-menu__list">
            <button type="button" role="menuitem" onClick={onAddOverride}>
              <span>
                <strong>Add Manual Override</strong>
                <small>Lock a value before AI review</small>
              </span>
            </button>
            <button type="button" role="menuitem" onClick={onViewOverrides}>
              <span>
                <strong>View Current Overrides</strong>
                <small>See mock locked values</small>
              </span>
            </button>
          </div>
        ) : null}
      </div>
    </div>
  );
}

function PlusMenuCategory({
  icon,
  label,
  helper,
  active,
  onSelect
}: {
  icon: ReactNode;
  label: string;
  helper: string;
  active: boolean;
  onSelect: () => void;
}) {
  return (
    <button
      className={active ? "is-active" : ""}
      type="button"
      role="menuitem"
      onClick={onSelect}
      onMouseEnter={onSelect}
    >
      <span className="prompt-plus-menu__icon">{icon}</span>
      <span>
        <strong>{label}</strong>
        <small>{helper}</small>
      </span>
      <ChevronRight size={14} />
    </button>
  );
}

function AddPresetForm({ onSave }: { onSave: (preset: OptimizationPreset) => void }) {
  const [label, setLabel] = useState("Clean Threads");
  const [presetPrompt, setPresetPrompt] = useState(
    "Prioritize clean threads, accurate fit, and reliable assembly surfaces."
  );

  return (
    <form
      className="manual-override-form"
      onSubmit={(event) => {
        event.preventDefault();
        onSave({ label, prompt: presetPrompt });
      }}
    >
      <label>
        <span>Preset name</span>
        <input value={label} onChange={(event) => setLabel(event.target.value)} />
      </label>
      <label>
        <span>Preset prompt text</span>
        <textarea value={presetPrompt} onChange={(event) => setPresetPrompt(event.target.value)} />
      </label>
      <p>When selected, this text is sent through the same mock prompt flow as if the user typed it.</p>
      <div>
        <button className="mock-modal__button" type="submit">Save Mock Preset</button>
      </div>
    </form>
  );
}

function ManualOverrideForm({ onSave }: { onSave: (label: string) => void }) {
  const [setting, setSetting] = useState("Ironing");
  const [value, setValue] = useState("Disabled");

  return (
    <form
      className="manual-override-form"
      onSubmit={(event) => {
        event.preventDefault();
        const nextSetting = setting.trim() || "Manual setting";
        const nextValue = value.trim() || "Mock value";
        onSave(`${nextSetting}: ${nextValue}`);
      }}
    >
      <label>
        <span>Setting name</span>
        <input value={setting} onChange={(event) => setSetting(event.target.value)} />
      </label>
      <label>
        <span>Value</span>
        <input value={value} onChange={(event) => setValue(event.target.value)} />
      </label>
      <p>Manual Overrides lock a value so AI can see it but cannot change it.</p>
      <div>
        <button className="mock-modal__button" type="submit">Save Mock Override</button>
      </div>
    </form>
  );
}

function StepHeader({ flowState }: { flowState: HeaderFlowState }) {
  const stepCopy: Record<HeaderFlowState, { title: string; eyebrow: string }> = {
    "no-model": { eyebrow: "Step 1", title: "Upload a model" },
    uploading: { eyebrow: "Loading", title: "Model upload confirmed" },
    "upload-complete": { eyebrow: "Complete", title: "Model loaded" },
    orient: { eyebrow: "Step 2", title: "Orient the model" },
    "orientation-saving": { eyebrow: "Saving", title: "Saving orientation" },
    "orientation-saved": { eyebrow: "Saved", title: "Orientation confirmed" },
    describe: { eyebrow: "Step 3", title: "Describe your print" },
    thinking: { eyebrow: "Reviewing", title: "Checking your print goal" },
    followup: { eyebrow: "Needs detail", title: "Answer a follow-up" },
    ready: { eyebrow: "Ready", title: "Start optimization" },
    optimizing: { eyebrow: "Optimizing", title: "Preparing setting plan" },
    "optimization-ready": { eyebrow: "Mock ready", title: "Optimization queued" },
    "sent-to-orca": { eyebrow: "Sent", title: "Orca handoff ready" }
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
  onOptimizationTransitionComplete,
  onSendAgain,
  onResetProject,
  onDescribeIntroComplete,
  optimizationPhrase,
  optimizationPhraseIndex,
  optimizationRunId
}: {
  flowState: FlowState;
  nextMissingQuestion?: RequirementKey;
  onUpload: () => void;
  onOrientationDone: () => void;
  onReview: () => void;
  onUseDefaults: () => void;
  onBeginOptimization: () => void;
  onOptimizationTransitionComplete: () => void;
  onSendAgain: () => void;
  onResetProject: () => void;
  onDescribeIntroComplete: () => void;
  optimizationPhrase: string;
  optimizationPhraseIndex: number;
  optimizationRunId: number;
}) {
  if (flowState === "no-model") {
    return (
      <TypedActionStep
        lines={[{ text: "Before I can recommend print settings, I need a 3D model to analyze. Upload your STL or 3MF file first.", kind: "p" }]}
        action={
          <button className="ai-primary-action" type="button" onClick={onUpload}>
            <Upload size={14} />
            Upload model
          </button>
        }
      />
    );
  }

  if (flowState === "uploading") {
    return (
      <TransitionCard
        title="Model loading"
        text="Parsing the selected STL or 3MF locally. The model file is not being uploaded."
        mode="loading"
      />
    );
  }

  if (flowState === "upload-complete") {
    return (
      <TransitionCard
        title="Model loaded"
        text="Geometry and model dimensions are ready. Moving to orientation review."
        mode="complete"
      />
    );
  }

  if (flowState === "orient") {
    return (
      <TypedActionStep
        lines={[
          {
            text: "Your model is loaded. Use Move, Rotate, Scale, or Basic lay-flat in the viewer. When it looks how you want it to print, confirm below.",
            kind: "p"
          }
        ]}
        action={
          <button className="ai-primary-action" type="button" onClick={onOrientationDone}>
            I finished orienting the model
          </button>
        }
      />
    );
  }

  if (flowState === "orientation-saving") {
    return (
      <TransitionCard
        title="Confirming orientation"
        text="Your current placement is ready for review. Export 3MF saves it in the project file."
        mode="loading"
      />
    );
  }

  if (flowState === "orientation-saved") {
    return (
      <TransitionCard
        title="Orientation confirmed"
        text="Your current orientation will be used for export. Next, describe what this print needs to do."
        mode="complete"
      />
    );
  }

  if (flowState === "describe") {
    return (
      <DescribeInstruction onComplete={onDescribeIntroComplete} onReview={onReview} />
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
      <TypedActionStep
        lines={[{ text: "I need a little more information before I can optimize the settings.", kind: "p" }]}
        extra={
          <div className="ai-followup-question">
            <strong>
              <InlineTypewriter
                text={followUpQuestions[nextMissingQuestion].label}
                speedMs={typewriterSpeedMs}
                cacheKey={`followup-question:${nextMissingQuestion}:label`}
              />
            </strong>
            <small>
              <InlineTypewriter
                text="Type your answer in the prompt box below."
                speedMs={typewriterSpeedMs}
                delayMs={followUpQuestions[nextMissingQuestion].label.length * typewriterSpeedMs + 60}
                cacheKey={`followup-question:${nextMissingQuestion}:helper`}
              />
            </small>
          </div>
        }
        action={
          <div className="ai-secondary-actions">
            <button type="button" onClick={onReview}>Submit answers</button>
            <button type="button" onClick={onUseDefaults}>Skip for now / Use safe defaults</button>
          </div>
        }
      />
    );
  }

  if (flowState === "ready") {
    return <ReadyOptimizationStep onBeginOptimization={onBeginOptimization} />;
  }

  if (flowState === "optimizing") {
    return <OptimizationStatus phrase={optimizationPhrase} phraseIndex={optimizationPhraseIndex} />;
  }

  if (flowState === "optimization-complete") {
    return (
      <OptimizationCompleteTransition
        runId={optimizationRunId}
        onComplete={onOptimizationTransitionComplete}
      />
    );
  }

  if (flowState === "sent-to-orca") {
    return (
      <TypedActionStep
        lines={[{ text: "Mock handoff complete. You can send the same plan again or reset the project to prepare another model.", kind: "p" }]}
        action={
          <div className="ai-secondary-actions ai-secondary-actions--handoff">
            <button type="button" onClick={onSendAgain}>Send again</button>
            <button type="button" onClick={onResetProject}>Reset project</button>
          </div>
        }
      />
    );
  }

  return (
    <TypedActionStep lines={[{ text: "Ready for the next mock phase. Real optimization is not implemented yet.", kind: "p" }]} />
  );
}

type TypewriterLine = {
  text: string;
  kind: "p" | "small";
};

function RequiredInformationCard({ requirements }: { requirements: RequirementDisplayItem[] }) {
  return (
    <section className="ai-flow-card ai-flow-card--checklist">
      <h2>
        <InlineTypewriter
          text="Required information"
          speedMs={typewriterSpeedMs}
          cacheKey="required-info:heading"
        />
      </h2>
      <div className="ai-setup-checklist">
        {requirements.map((item, index) => (
          <TypedRequirementRow item={item} index={index} key={item.label} />
        ))}
      </div>
    </section>
  );
}

function TypedRequirementRow({ item, index }: { item: RequirementDisplayItem; index: number }) {
  const labelDelayMs = 120 + index * 125;
  const valueDelayMs = labelDelayMs + item.label.length * typewriterSpeedMs + 45;

  return (
    <div className={`ai-requirement ai-requirement--${item.state}`}>
      <span>
        {item.state === "complete" ? <Check size={12} /> : item.state === "needs" ? <AlertCircle size={12} /> : <Circle size={8} />}
      </span>
      <div>
        <strong>
          <InlineTypewriter
            text={item.label}
            speedMs={typewriterSpeedMs}
            delayMs={labelDelayMs}
            cacheKey={`required-info:${item.label}:label`}
          />
        </strong>
        <small>
          <InlineTypewriter
            text={item.value}
            speedMs={typewriterSpeedMs}
            delayMs={valueDelayMs}
            cacheKey={`required-info:${item.label}:value:${item.value}`}
          />
        </small>
      </div>
    </div>
  );
}

const readySummaryRows = [
  { label: "Model", value: "bracket-arm-v04.stl" },
  { label: "Dimensions", value: "146 x 38 x 16 mm" },
  { label: "Printer", value: "P1S" },
  { label: "Nozzle Size", value: "0.4 mm" },
  { label: "Bed Type", value: "Textured PEI" },
  { label: "Filament", value: "PLA" }
];

function ReadyOptimizationStep({ onBeginOptimization }: { onBeginOptimization: () => void }) {
  const [introComplete, setIntroComplete] = useState(false);
  const [summaryComplete, setSummaryComplete] = useState(false);

  return (
    <div className="ai-step-body ai-step-body--typewriter">
      <TypewriterLines
        lines={[{ text: "I have enough information to start the settings pass.", kind: "p" }]}
        speedMs={typewriterSpeedMs}
        onComplete={() => setIntroComplete(true)}
      />
      {introComplete ? <TypedSummaryCard rows={readySummaryRows} onComplete={() => setSummaryComplete(true)} /> : null}
      {summaryComplete ? (
        <div className="ai-step-action-slot">
          <button className="ai-primary-action ai-primary-action--strong" type="button" onClick={onBeginOptimization}>
            Begin Print Setting Optimization
          </button>
        </div>
      ) : null}
    </div>
  );
}

function TypedSummaryCard({ rows, onComplete }: { rows: { label: string; value: string }[]; onComplete: () => void }) {
  return (
    <div className="ai-summary-card">
      {rows.map((row, index) => {
        const labelDelayMs = index * 110;
        const valueDelayMs = labelDelayMs + row.label.length * typewriterSpeedMs + 40;
        const isLastRow = index === rows.length - 1;

        return (
          <span className="ai-summary-card__row" key={row.label}>
            <strong>
              <InlineTypewriter
                text={row.label}
                speedMs={typewriterSpeedMs}
                delayMs={labelDelayMs}
                cacheKey={`ready-summary:${row.label}:label`}
              />
            </strong>
            <span className="ai-summary-card__value">
              <InlineTypewriter
                text={row.value}
                speedMs={typewriterSpeedMs}
                delayMs={valueDelayMs}
                cacheKey={`ready-summary:${row.label}:value:${row.value}`}
                onComplete={isLastRow ? onComplete : undefined}
              />
            </span>
          </span>
        );
      })}
    </div>
  );
}

function TypedActionStep({
  lines,
  extra,
  action,
  speedMs = typewriterSpeedMs,
  onComplete
}: {
  lines: TypewriterLine[];
  extra?: ReactNode;
  action?: ReactNode;
  speedMs?: number;
  onComplete?: () => void;
}) {
  const [complete, setComplete] = useState(false);

  return (
    <div className="ai-step-body ai-step-body--typewriter">
      <TypewriterLines lines={lines} speedMs={speedMs} onComplete={() => {
        setComplete(true);
        onComplete?.();
      }} />
      {complete && extra ? extra : null}
      {action ? <div className="ai-step-action-slot">{action}</div> : null}
    </div>
  );
}

function DescribeInstruction({ onComplete, onReview }: { onComplete: () => void; onReview: () => void }) {
  const [complete, setComplete] = useState(false);

  return (
    <TypedActionStep
      lines={[
        { text: describeMainInstruction, kind: "p" },
        { text: describeHelperInstruction, kind: "small" }
      ]}
      speedMs={describeTypewriterSpeedMs}
      onComplete={() => {
        setComplete(true);
        onComplete();
      }}
      action={
        <button className="ai-primary-action" type="button" onClick={onReview} disabled={!complete}>
          Review my print goal
        </button>
      }
    />
  );
}

function TypewriterLines({ lines, speedMs, onComplete }: { lines: TypewriterLine[]; speedMs: number; onComplete?: () => void }) {
  const lineSignature = lines.map((line) => `${line.kind}:${line.text}`).join("|");
  const initialState = () => getInitialTypewriterState(lines);
  const [lineIndex, setLineIndex] = useState(initialState().lineIndex);
  const [displayLines, setDisplayLines] = useState(initialState().displayLines);
  const completedRef = useRef(false);
  const onCompleteRef = useRef(onComplete);

  useEffect(() => {
    onCompleteRef.current = onComplete;
  }, [onComplete]);

  useEffect(() => {
    const nextState = getInitialTypewriterState(lines);
    setLineIndex(nextState.lineIndex);
    setDisplayLines(nextState.displayLines);
    completedRef.current = false;

    if (nextState.lineIndex >= lines.length) {
      completedRef.current = true;
      window.setTimeout(() => onCompleteRef.current?.(), 0);
    }
  }, [lineSignature]);

  useEffect(() => {
    const currentLine = lines[lineIndex];

    if (!currentLine) {
      if (!completedRef.current) {
        completedRef.current = true;
        onCompleteRef.current?.();
      }
      return;
    }

    if (typedTextCache.has(getTypewriterLineKey(currentLine))) {
      setDisplayLines((current) => current.map((text, index) => (index === lineIndex ? currentLine.text : text)));
      setLineIndex((currentIndex) => currentIndex + 1);
      return;
    }

    const timer = window.setInterval(() => {
      setDisplayLines((current) => {
        const currentText = current[lineIndex] ?? "";
        const next = currentLine.text.slice(0, currentText.length + 1);
        const nextLines = current.map((text, index) => (index === lineIndex ? next : text));

        if (next.length === currentLine.text.length) {
          window.clearInterval(timer);
          typedTextCache.add(getTypewriterLineKey(currentLine));
          window.setTimeout(() => {
            setLineIndex((currentIndex) => currentIndex + 1);
          }, 80);
        }

        return nextLines;
      });
    }, speedMs);

    return () => window.clearInterval(timer);
  }, [lineIndex, lineSignature, speedMs]);

  return (
    <>
      {lines.map((line, index) => {
        const text = displayLines[index] ?? "";

        if (!text && index > lineIndex) {
          return null;
        }

        return <TypedLine line={line} text={text} active={index === lineIndex && text.length < line.text.length} key={`${line.kind}-${index}-${line.text}`} />;
      })}
    </>
  );
}

function getInitialTypewriterState(lines: TypewriterLine[]) {
  const firstUntypedIndex = lines.findIndex((line) => !typedTextCache.has(getTypewriterLineKey(line)));

  return {
    lineIndex: firstUntypedIndex === -1 ? lines.length : firstUntypedIndex,
    displayLines: lines.map((line, index) => {
      if (firstUntypedIndex === -1 || index < firstUntypedIndex || typedTextCache.has(getTypewriterLineKey(line))) {
        return line.text;
      }

      return "";
    })
  };
}

function getTypewriterLineKey(line: TypewriterLine) {
  return `${line.kind}:${line.text}`;
}

function TypedLine({ line, text, active = false }: { line: TypewriterLine; text: string; active?: boolean }) {
  const className = `ai-typewriter-line ${line.kind === "small" ? "ai-typewriter-line--helper" : ""}`;

  if (line.kind === "small") {
    return (
      <small className={className}>
        {text}
        {active ? <span className="ai-typewriter-caret" aria-hidden="true" /> : null}
      </small>
    );
  }

  return (
    <p className={className}>
      {text}
      {active ? <span className="ai-typewriter-caret" aria-hidden="true" /> : null}
    </p>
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

function OptimizationCompleteTransition({ runId, onComplete }: { runId: number; onComplete: () => void }) {
  const onCompleteRef = useRef(onComplete);

  useEffect(() => {
    onCompleteRef.current = onComplete;
  }, [onComplete]);

  useEffect(() => {
    const holdTimer = window.setTimeout(() => {
      onCompleteRef.current();
    }, 1400);

    return () => window.clearTimeout(holdTimer);
  }, [runId]);

  return (
    <div className="ai-final-review-card">
      <header className="ai-final-review-card__header">
        <span className="ai-final-review-card__check" aria-hidden="true">
          <Check size={14} />
        </span>
        <strong className="ai-final-review-card__title">Optimization complete</strong>
      </header>
    </div>
  );
}

function TransitionCard({
  title,
  text,
  mode = "complete",
  cacheKey,
  completeDelayMs = 0,
  onComplete
}: {
  title: string;
  text: string;
  mode?: "loading" | "complete";
  cacheKey?: string;
  completeDelayMs?: number;
  onComplete?: () => void;
}) {
  return (
    <div className={`ai-transition-card ai-transition-card--${mode}`}>
      <span className="ai-transition-card__check">
        {mode === "loading" ? <Loader2 size={14} /> : <Check size={14} />}
      </span>
      <div>
        <strong>{title}</strong>
        <p>
          <InlineTypewriter
            text={text}
            speedMs={typewriterSpeedMs}
            cacheKey={cacheKey}
            completeDelayMs={completeDelayMs}
            onComplete={onComplete}
          />
        </p>
      </div>
      <span className="ai-transition-card__bar" aria-hidden="true" />
    </div>
  );
}

function InlineTypewriter({
  text,
  speedMs,
  delayMs = 0,
  cacheKey,
  completeDelayMs = 0,
  onComplete
}: {
  text: string;
  speedMs: number;
  delayMs?: number;
  cacheKey?: string;
  completeDelayMs?: number;
  onComplete?: () => void;
}) {
  const textKey = cacheKey ?? getInlineTypewriterKey(text);
  const [visibleText, setVisibleText] = useState(() => (typedTextCache.has(textKey) ? text : ""));
  const onCompleteRef = useRef(onComplete);
  const completionCalledRef = useRef(false);

  useEffect(() => {
    onCompleteRef.current = onComplete;
  }, [onComplete]);

  useEffect(() => {
    completionCalledRef.current = false;
  }, [textKey]);

  useEffect(() => {
    if (visibleText !== text || completionCalledRef.current) {
      return;
    }

    completionCalledRef.current = true;
    const completionTimer = window.setTimeout(() => {
      onCompleteRef.current?.();
    }, completeDelayMs);

    return () => window.clearTimeout(completionTimer);
  }, [completeDelayMs, text, visibleText]);

  useEffect(() => {
    if (typedTextCache.has(textKey)) {
      setVisibleText(text);
      return;
    }

    setVisibleText("");
    let timer: number | null = null;

    const startTimer = window.setTimeout(() => {
      timer = window.setInterval(() => {
        setVisibleText((current) => {
          const next = text.slice(0, current.length + 1);

          if (next.length === text.length) {
            if (timer) {
              window.clearInterval(timer);
            }
            typedTextCache.add(textKey);
          }

          return next;
        });
      }, speedMs);
    }, delayMs);

    return () => {
      window.clearTimeout(startTimer);
      if (timer) {
        window.clearInterval(timer);
      }
    };
  }, [completeDelayMs, delayMs, speedMs, text, textKey]);

  return (
    <>
      {visibleText}
      {visibleText.length < text.length ? <span className="ai-typewriter-caret" aria-hidden="true" /> : null}
    </>
  );
}

function getInlineTypewriterKey(text: string) {
  return `inline:${text}`;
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
