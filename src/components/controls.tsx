import type { ReactNode } from "react";
import { Check, ChevronDown, Circle, Lock, SendHorizontal } from "lucide-react";
import type { SelectOption, StatusTone, TableColumn, TableRow } from "../types";

export function StatusChip({ tone, children }: { tone: StatusTone; children: ReactNode }) {
  return <span className={`status-chip status-chip--${tone}`}>{children}</span>;
}

export function ToolbarButton({
  icon: Icon,
  label,
  active = false,
  disabled = false,
  onClick
}: {
  icon?: React.ComponentType<{ size?: number }>;
  label: string;
  active?: boolean;
  disabled?: boolean;
  onClick?: () => void;
}) {
  return (
    <button className={`toolbar-button ${active ? "is-active" : ""}`} type="button" disabled={disabled} onClick={onClick}>
      {Icon ? <Icon size={15} /> : null}
      <span>{label}</span>
    </button>
  );
}

export function Panel({ title, meta, children }: { title: string; meta?: string; children: ReactNode }) {
  return (
    <section className="panel">
      <header className="panel__header">
        <div>
          <h2>{title}</h2>
          {meta ? <p>{meta}</p> : null}
        </div>
      </header>
      <div className="panel__body">{children}</div>
    </section>
  );
}

export function DataRow({ label, value, tone }: { label: string; value: string; tone?: StatusTone }) {
  return (
    <div className="data-row">
      <span>{label}</span>
      {tone ? <StatusChip tone={tone}>{value}</StatusChip> : <strong>{value}</strong>}
    </div>
  );
}

export function Field({ value, unit }: { value: string; unit?: string }) {
  return (
    <div className="field">
      <span>{value}</span>
      {unit ? <em>{unit}</em> : null}
    </div>
  );
}

export function SelectField({ value, options }: { value: string; options: SelectOption[] }) {
  const selected = options.find((option) => option.value === value) ?? options[0];

  return (
    <div className="field field--select">
      <span>{selected.label}</span>
      <ChevronDown size={14} />
    </div>
  );
}

export function Toggle({ checked = false }: { checked?: boolean }) {
  return (
    <span className={`toggle ${checked ? "is-checked" : ""}`}>
      <span />
    </span>
  );
}

export function SegmentControl({ items, active }: { items: string[]; active: string }) {
  return (
    <div className="segment-control">
      {items.map((item) => (
        <button className={item === active ? "is-active" : ""} type="button" key={item}>
          {item}
        </button>
      ))}
    </div>
  );
}

export function CompactTable({ columns, rows }: { columns: TableColumn[]; rows: TableRow[] }) {
  return (
    <div className="compact-table">
      <div className="compact-table__head">
        {columns.map((column) => (
          <span key={column.key} style={{ width: column.width }}>
            {column.label}
          </span>
        ))}
      </div>
      {rows.map((row, index) => (
        <div className="compact-table__row" key={`${row[columns[0].key]}-${index}`}>
          {columns.map((column) => (
            <span key={column.key} style={{ width: column.width }}>
              {row[column.key]}
            </span>
          ))}
        </div>
      ))}
    </div>
  );
}

export function ChecklistItem({ label, value, done }: { label: string; value: string; done: boolean }) {
  return (
    <div className="checklist-item">
      <span className={done ? "checklist-item__mark is-done" : "checklist-item__mark"}>
        {done ? <Check size={12} /> : <Circle size={8} />}
      </span>
      <div>
        <strong>{label}</strong>
        <small>{value}</small>
      </div>
    </div>
  );
}

export function PromptBox() {
  return (
    <div className="prompt-box">
      <button type="button">+</button>
      <span>Describe what this print is for...</span>
      <button type="button" aria-label="Send mock prompt">
        <SendHorizontal size={15} />
      </button>
    </div>
  );
}

export function LockNote({ children }: { children: ReactNode }) {
  return (
    <div className="lock-note">
      <Lock size={13} />
      <span>{children}</span>
    </div>
  );
}
