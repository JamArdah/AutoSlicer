import { useState } from "react";
import { rightTools } from "../data/mock";
import { useMockUI } from "./MockUI";

export function RightToolRail() {
  const [activeTool, setActiveTool] = useState("Move");
  const { showToast } = useMockUI();

  return (
    <aside className="right-tool-rail" aria-label="Build plate tools">
      <div className="tool-stack" role="toolbar" aria-label="Viewer tools">
        {rightTools.map((tool) => {
          const Icon = tool.icon;
          return (
            <button
              className={activeTool === tool.label ? "is-active" : ""}
              type="button"
              key={tool.label}
              title={`${tool.label} mock tool`}
              aria-label={`${tool.label} mock tool`}
              aria-pressed={activeTool === tool.label}
              onClick={() => {
                setActiveTool(tool.label);
                showToast(`${tool.label} tool selected. Viewer transforms are mock-only.`, "info");
              }}
            >
              <Icon size={25} strokeWidth={1.8} />
              <span className="sr-only">{tool.label}</span>
            </button>
          );
        })}
      </div>
    </aside>
  );
}
