import { Check } from "lucide-react";
import { useEffect, useState } from "react";
import { workflowSteps } from "../data/mock";

const workflowHelp = [
  "Add a model file so AutoSlicer knows what project you want to prepare.",
  "Rotate and position the model before asking for print recommendations.",
  "Describe what the part is for so the AI can choose better settings.",
  "Mock optimization will combine your inputs into a safe print plan later.",
  "Review the suggested settings before creating the Orca-ready project.",
  "Export your model with the selected base profiles using Export 3MF, then review it in OrcaSlicer."
];

export function WorkflowBar() {
  const [activeStep, setActiveStep] = useState(0);
  const [completedThrough, setCompletedThrough] = useState(-1);
  const [travelingFrom, setTravelingFrom] = useState<number | null>(null);
  const [hoveredStep, setHoveredStep] = useState<number | null>(null);

  useEffect(() => {
    function handleProgress(event: Event) {
      const detail = (event as CustomEvent<{ completedStep: number; activeStep: number; reset?: boolean }>).detail;

      if (!detail) {
        return;
      }

      if (detail.reset) {
        setActiveStep(0);
        setCompletedThrough(-1);
        setTravelingFrom(null);
        return;
      }

      setTravelingFrom(detail.completedStep);
      window.setTimeout(() => {
        setCompletedThrough((current) => Math.max(current, detail.completedStep));
        setActiveStep(detail.activeStep);
        setTravelingFrom(null);
      }, 620);
    }

    window.addEventListener("autoslicer:workflow-progress", handleProgress);
    return () => window.removeEventListener("autoslicer:workflow-progress", handleProgress);
  }, []);

  return (
    <footer className="workflow-bar">
      <div className="workflow-steps">
        {workflowSteps.map((step, index) => {
          const state = index <= completedThrough ? "done" : index === activeStep ? "active" : index > 3 ? "locked" : "next";

          return (
            <div
              className="workflow-step-wrap"
              key={step.label}
              onMouseEnter={() => setHoveredStep(index)}
              onMouseLeave={() => setHoveredStep((current) => (current === index ? null : current))}
            >
              <div
                className={`workflow-step workflow-step--${state} ${travelingFrom === index ? "is-traveling" : ""}`}
                role="listitem"
                aria-label={`${step.label}. ${workflowHelp[index]}`}
              >
                <span>{state === "done" ? <Check size={13} /> : index + 1}</span>
                <strong>{step.label}</strong>
              </div>
              {hoveredStep === index ? (
                <div className="workflow-step-tooltip" role="status" aria-live="polite">
                  {workflowHelp[index]}
                </div>
              ) : null}
            </div>
          );
        })}
      </div>
    </footer>
  );
}
