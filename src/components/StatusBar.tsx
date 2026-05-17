import { AlertTriangle, Circle, Cpu, Database, ShieldCheck } from "lucide-react";
import { StatusChip } from "./controls";

export function StatusBar() {
  return (
    <footer className="status-bar">
      <div className="status-bar__left">
        <AlertTriangle size={15} />
        <span>Mock-only Phase 1 shell. No slicing, printer sending, Orca writes, AI calls, or billing.</span>
      </div>
      <div className="status-bar__right">
        <StatusChip tone="idle"><Circle size={9} /> idle</StatusChip>
        <StatusChip tone="ai"><Cpu size={11} /> MockProvider</StatusChip>
        <StatusChip tone="idle"><Database size={11} /> Local mock data</StatusChip>
        <StatusChip tone="ok"><ShieldCheck size={11} /> Privacy locked</StatusChip>
      </div>
    </footer>
  );
}
