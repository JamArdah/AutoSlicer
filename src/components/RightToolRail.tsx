import { useEffect, useState } from "react";
import { rightTools } from "../data/mock";

const toolButtonSize = 52;
const toolButtonGap = 6;

export function RightToolRail() {
  const [activeTool, setActiveTool] = useState<string | null>(null);
  const [indicatorState, setIndicatorState] = useState({
    index: 0,
    visible: true,
    animate: false
  });

  useEffect(() => {
    const nextIndex = activeTool ? rightTools.findIndex((tool) => tool.label === activeTool) : -1;

    if (activeTool === null) {
      setIndicatorState((current) =>
        current.visible ? { ...current, visible: false, animate: false } : current
      );
      return;
    }

    setIndicatorState((current) => {
      const isFirstSelection = !current.visible;
      const shouldAnimate = !isFirstSelection && current.index !== nextIndex;

      return {
        index: nextIndex,
        visible: true,
        animate: shouldAnimate
      };
    });
  }, [activeTool]);

  return (
    <aside className="right-tool-rail" aria-label="Build plate tools">
      <div className="tool-stack" role="toolbar" aria-label="Viewer tools">
        <span
          className={`tool-stack__indicator ${indicatorState.visible ? "is-ready" : ""} ${indicatorState.animate ? "is-animating" : ""}`}
          style={{
            transform: `translateY(${indicatorState.index * (toolButtonSize + toolButtonGap)}px)`
          }}
          aria-hidden="true"
        />
        {rightTools.map((tool) => {
          const Icon = tool.icon;
          const isPlaceOnFace = tool.label === "Place on Face";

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
                  return current === tool.label ? null : tool.label;
                });
              }}
            >
              <Icon size={isPlaceOnFace ? 33 : 25} strokeWidth={1.8} />
              <span className="sr-only">{tool.label}</span>
            </button>
          );
        })}
      </div>
    </aside>
  );
}
