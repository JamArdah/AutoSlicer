import { Bot } from "lucide-react";
import { PromptBox } from "./controls";

export function AIAssistantPanel() {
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

      <div className="ai-panel__prompt">
        <PromptBox />
      </div>
    </aside>
  );
}
