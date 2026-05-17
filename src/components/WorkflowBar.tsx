import { workflowSteps } from "../data/mock";

export function WorkflowBar() {
  return (
    <footer className="workflow-bar">
      <div className="workflow-steps">
        {workflowSteps.map((step, index) => (
          <div className={`workflow-step workflow-step--${step.state}`} key={step.label}>
            <span>{index + 1}</span>
            <strong>{step.label}</strong>
          </div>
        ))}
      </div>
    </footer>
  );
}
