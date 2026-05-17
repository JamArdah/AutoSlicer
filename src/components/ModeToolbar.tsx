import { Bot, FileText, History, Layers3, Play, Printer, ScanSearch, Settings, Sparkles } from "lucide-react";
import { IconButton, StatusChip, ToolButton } from "./controls";
import type { PageId } from "../types";

export function ModeToolbar({ activePage, onNavigate }: { activePage: PageId; onNavigate: (page: PageId) => void }) {
  return (
    <div className="mode-toolbar">
      <div className="mode-toolbar__left">
        <div className="toolbar-group">
          <ToolButton icon={Layers3} label="Prepare" active={activePage === "new-project"} onClick={() => onNavigate("new-project")} />
          <ToolButton icon={Bot} label="AI Review" active={activePage === "ai-settings"} onClick={() => onNavigate("ai-settings")} />
          <ToolButton icon={History} label="History" active={activePage === "history"} onClick={() => onNavigate("history")} />
          <ToolButton icon={Settings} label="Settings" active={activePage === "settings"} onClick={() => onNavigate("settings")} />
        </div>
        <div className="toolbar-separator" />
        <div className="toolbar-group toolbar-group--status">
          <StatusChip tone="warn">Orca path: test install</StatusChip>
          <StatusChip tone="idle">P1S 0.4 nozzle</StatusChip>
          <StatusChip tone="idle">PLA+ white</StatusChip>
          <StatusChip tone="ai">MockProvider local</StatusChip>
        </div>
      </div>

      <div className="mode-toolbar__right">
        <div className="toolbar-group">
          <ToolButton icon={ScanSearch} label="Analyze mock" disabled />
          <ToolButton icon={Sparkles} label="Optimize mock" disabled />
          <ToolButton icon={FileText} label="Report mock" disabled />
          <IconButton icon={Play} label="Open in Orca disabled" disabled />
          <IconButton icon={Printer} label="Printer sending disabled" disabled />
        </div>
      </div>
    </div>
  );
}
