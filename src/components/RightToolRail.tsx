import { useState } from "react";
import { rightTools } from "../data/mock";
import { useMockUI } from "./MockUI";

export function RightToolRail() {
  const [activeTool, setActiveTool] = useState<string | null>("Move");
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
                setActiveTool((current) => {
                  const nextTool = current === tool.label ? null : tool.label;

                  showToast(
                    nextTool
                      ? `${tool.label} tool selected. Viewer transforms are mock-only.`
                      : `${tool.label} tool cleared. No viewer tool is selected.`,
                    "info"
                  );

                  return nextTool;
                });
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
