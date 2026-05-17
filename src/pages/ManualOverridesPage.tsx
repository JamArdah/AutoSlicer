import { overrideColumns, overrideRows } from "../data/mock";
import { CompactTable, ControlRow, MockInput, SettingsGroup, ToolButton } from "../components/controls";
import { Plus, Search } from "lucide-react";

export function ManualOverridesPage() {
  return (
    <div className="table-workspace">
      <section className="table-panel">
        <div className="page-title-row">
          <div>
            <h1>Manual Overrides</h1>
            <p>Exact test values the mock AI must not change</p>
          </div>
          <div className="button-row">
            <ToolButton icon={Search} label="Find setting" />
            <ToolButton icon={Plus} label="Add override" />
          </div>
        </div>
        <CompactTable columns={overrideColumns} rows={overrideRows} />
        <SettingsGroup title="Selected override detail">
          <ControlRow label="Setting key"><MockInput value="ironing_enabled" /></ControlRow>
          <ControlRow label="Manual value"><MockInput value="Disabled" /></ControlRow>
          <ControlRow label="Validation"><MockInput value="Accepted by mock validator" /></ControlRow>
          <ControlRow label="AI behavior"><MockInput value="Visible but not editable" /></ControlRow>
        </SettingsGroup>
      </section>
    </div>
  );
}
