import type { ReactNode } from "react";
import { ChevronDown, Square } from "lucide-react";
import type { SelectOption, StatusTone, TableColumn, TableRow } from "../types";

export function StatusChip({ tone, children }: { tone: StatusTone; children: ReactNode }) {
  return <span className={`status-chip status-chip--${tone}`}>{children}</span>;
}

export function ToolButton({
  icon: Icon,
  label,
  active = false,
  disabled = false,
  onClick
}: {
  icon: React.ComponentType<{ size?: number }>;
  label: string;
  active?: boolean;
  disabled?: boolean;
  onClick?: () => void;
}) {
  return (
    <button className={`tool-button ${active ? "tool-button--active is-active" : ""}`} type="button" disabled={disabled} title={label} onClick={onClick}>
      <Icon size={17} />
      <span>{label}</span>
    </button>
  );
}

export function IconButton({
  icon: Icon,
  label,
  active = false,
  disabled = false
}: {
  icon: React.ComponentType<{ size?: number }>;
  label: string;
  active?: boolean;
  disabled?: boolean;
}) {
  return (
    <button className={`icon-button ${active ? "is-active" : ""}`} type="button" disabled={disabled} title={label}>
      <Icon size={17} />
    </button>
  );
}

export function SettingsGroup({ title, tools, children }: { title: string; tools?: ReactNode; children: ReactNode }) {
  return (
    <section className="settings-group">
      <div className="settings-group__header">
        <span className="settings-group__title">{title}</span>
        {tools ? <div className="settings-group__tools">{tools}</div> : null}
      </div>
      <div className="settings-group__body">{children}</div>
    </section>
  );
}

export function ControlRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="control-row">
      <span className="control-row__label">{label}</span>
      <div className="control-row__control">{children}</div>
    </div>
  );
}

export function MockSelect({ value, options }: { value: string; options: SelectOption[] }) {
  const selected = options.find((option) => option.value === value) ?? options[0];

  return (
    <button className="mock-select" type="button">
      <span>{selected.label}</span>
      <ChevronDown size={15} />
    </button>
  );
}

export function MockInput({ value, unit }: { value: string; unit?: string }) {
  return (
    <div className="mock-input">
      <span>{value}</span>
      {unit ? <em>{unit}</em> : null}
    </div>
  );
}

export function MockToggle({ checked = false }: { checked?: boolean }) {
  return (
    <button className={`mock-toggle ${checked ? "is-checked" : ""}`} type="button" aria-pressed={checked}>
      <span />
    </button>
  );
}

export function MockCheckbox({ checked = false }: { checked?: boolean }) {
  return (
    <span className={`mock-checkbox ${checked ? "is-checked" : ""}`}>
      {checked ? <Square size={9} fill="currentColor" strokeWidth={0} /> : null}
    </span>
  );
}

export function SegmentedTabs({ tabs, active }: { tabs: string[]; active: string }) {
  return (
    <div className="segmented-tabs">
      {tabs.map((tab) => (
        <button className={tab === active ? "is-active" : ""} type="button" key={tab}>
          {tab}
        </button>
      ))}
    </div>
  );
}

export function CompactTable({ columns, rows }: { columns: TableColumn[]; rows: TableRow[] }) {
  return (
    <div className="compact-table" role="table">
      <div className="compact-table__head" role="row">
        {columns.map((column) => (
          <span key={column.key} style={{ width: column.width }} role="columnheader">
            {column.label}
          </span>
        ))}
      </div>
      {rows.map((row, index) => (
        <div className="compact-table__row" role="row" key={`${row[columns[0].key]}-${index}`}>
          {columns.map((column) => (
            <span key={column.key} style={{ width: column.width }} role="cell">
              {row[column.key]}
            </span>
          ))}
        </div>
      ))}
    </div>
  );
}

export function ProjectTile({ name, date, material, state }: { name: string; date: string; material: string; state: string }) {
  return (
    <button className="project-tile" type="button">
      <div className="project-tile__thumb">
        <div className="project-tile__model" />
        <div className="project-tile__grid" />
      </div>
      <strong>{name}</strong>
      <span>{date}</span>
      <small>{material} / {state}</small>
    </button>
  );
}

export function BuildPlateMock({ compact = false }: { compact?: boolean }) {
  return (
    <div className={`build-plate ${compact ? "build-plate--compact" : ""}`}>
      <div className="build-plate__label">
        <span>AutoSlicer Build Plate</span>
        <span>Plate 01</span>
      </div>
      <div className="build-plate__model" />
      <div className="build-plate__axes">
        <span className="build-plate__axis">X</span>
        <span className="build-plate__axis">Y</span>
        <span className="build-plate__axis">Z</span>
      </div>
      <div className="build-plate__side-tools" aria-hidden="true">
        <span>Move</span>
        <span>Rotate</span>
        <span>Scale</span>
        <span>Lay flat</span>
      </div>
      <div className="build-plate__view-cube">
        <span>Top</span>
        <span>Front</span>
      </div>
      <div className="build-plate__footer">bracket-arm-v04.stl / 82.4 x 48.0 x 31.6 mm / 142k triangles</div>
    </div>
  );
}
