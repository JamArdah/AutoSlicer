import { rightTools } from "../data/mock";

export function RightToolRail() {
  return (
    <aside className="right-tool-rail" aria-label="Build plate tools">
      <div className="tool-stack" role="toolbar" aria-label="Viewer tools">
        {rightTools.map((tool) => {
          const Icon = tool.icon;
          return (
            <button type="button" key={tool.label} title={`${tool.label} mock tool`} aria-label={`${tool.label} mock tool`}>
              <Icon size={25} strokeWidth={1.8} />
              <span className="sr-only">{tool.label}</span>
            </button>
          );
        })}
      </div>
    </aside>
  );
}
