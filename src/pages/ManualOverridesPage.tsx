import { useMemo, useState } from "react";
import { Plus, Search } from "lucide-react";
import { WorkspaceFrame } from "../components/SlicerPlate";
import { CompactTable, DataRow, LockNote, Panel, ToolbarButton } from "../components/controls";
import { useMockUI } from "../components/MockUI";
import { overrideColumns, overrideRows } from "../data/mock";

export function ManualOverridesPage() {
  const { showToast, openModal, confirm } = useMockUI();
  const [query, setQuery] = useState("");
  const [rows, setRows] = useState(overrideRows);
  const filteredRows = useMemo(
    () => rows.filter((row) => `${row.setting} ${row.value} ${row.status} ${row.scope}`.toLowerCase().includes(query.toLowerCase())),
    [query, rows]
  );

  return (
    <WorkspaceFrame title="Manual Overrides" subtitle="Slicer-style exact-value control table" plateVariant="dimmed">
      <div className="workspace-dock workspace-dock--wide">
        <div className="panel-action-row">
          <label className="mock-search-field">
            <Search size={14} />
            <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Find setting" />
          </label>
          <ToolbarButton
            icon={Plus}
            label="Add Exact Value"
            onClick={() =>
              openModal({
                title: "Add Manual Override",
                body: <p>This is a placeholder dialog. Future phases will validate exact values against the setting registry.</p>
              })
            }
          />
        </div>
        <Panel title="Locked manual values" meta="AI can read these values but cannot change them">
          <CompactTable columns={overrideColumns} rows={filteredRows} />
          <div className="row-action-list">
            {filteredRows.map((row) => (
              <div key={`${row.setting}-${row.value}`}>
                <span>{row.setting}</span>
                <button
                  type="button"
                  onClick={() =>
                    openModal({
                      title: `Edit ${row.setting}`,
                      body: <p>Edit is placeholder-only. No setting registry or validator was used.</p>
                    })
                  }
                >
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() =>
                    confirm(`Remove ${row.setting}?`, <p>This removes the mock row from local UI state only.</p>, () => {
                      setRows((current) => current.filter((item) => item.setting !== row.setting));
                      showToast(`${row.setting} removed from mock overrides.`, "ok");
                    })
                  }
                >
                  Remove
                </button>
              </div>
            ))}
          </div>
        </Panel>
        <Panel title="Selected override" meta="Mock validation result">
          <DataRow label="Setting key" value="ironing_enabled" />
          <DataRow label="Manual value" value="Disabled" />
          <DataRow label="Validation" value="Accepted by mock validator" />
          <LockNote>Future validator blocks impossible values and warns risky ones.</LockNote>
        </Panel>
      </div>
    </WorkspaceFrame>
  );
}
