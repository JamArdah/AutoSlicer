import { learnedColumns, learnedRows } from "../data/mock";
import { CompactTable, ControlRow, MockToggle, SettingsGroup } from "../components/controls";

export function LearnedPreferencesPage() {
  return (
    <div className="table-workspace">
      <section className="table-panel">
        <div className="table-toolbar">
          <div>
            <h1>Learned Preferences</h1>
            <p>Test lessons derived from local mock print feedback</p>
          </div>
        </div>
        <CompactTable columns={learnedColumns} rows={learnedRows} />
        <SettingsGroup title="Learning controls">
          <ControlRow label="Use local lessons"><MockToggle checked /></ControlRow>
          <ControlRow label="Share anonymously"><MockToggle /></ControlRow>
          <ControlRow label="Review before applying"><MockToggle checked /></ControlRow>
        </SettingsGroup>
      </section>
    </div>
  );
}
