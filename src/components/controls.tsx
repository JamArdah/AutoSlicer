import { useState, type ChangeEvent, type FormEvent, type ReactNode } from "react";
import { Check, ChevronDown, Circle, Lock, SendHorizontal, type LucideIcon } from "lucide-react";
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
  icon?: LucideIcon;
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

export function SelectField({
  value,
  options,
  onChange,
  disabled = false
}: {
  value: string;
  options: SelectOption[];
  onChange?: (value: string) => void;
  disabled?: boolean;
}) {
  const [localValue, setLocalValue] = useState(value);
  const currentValue = onChange ? value : localValue;
  const selected = options.find((option) => option.value === currentValue) ?? options[0];

  function handleChange(event: ChangeEvent<HTMLSelectElement>) {
    const nextValue = event.target.value;
    setLocalValue(nextValue);
    onChange?.(nextValue);
  }

  return (
    <label className={`field field--select ${disabled ? "is-disabled" : ""}`}>
      <span>{selected.label}</span>
      <ChevronDown size={14} />
      <select value={selected.value} disabled={disabled} onChange={handleChange} aria-label={selected.label}>
        {options.map((option) => (
          <option value={option.value} key={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  );
}

export function Toggle({
  checked = false,
  onChange,
  disabled = false,
  label = "Toggle setting"
}: {
  checked?: boolean;
  onChange?: (checked: boolean) => void;
  disabled?: boolean;
  label?: string;
}) {
  const [localChecked, setLocalChecked] = useState(checked);
  const isChecked = onChange ? checked : localChecked;

  function handleClick() {
    if (disabled) {
      return;
    }

    const nextChecked = !isChecked;
    setLocalChecked(nextChecked);
    onChange?.(nextChecked);
  }

  return (
    <button
      className={`toggle ${isChecked ? "is-checked" : ""}`}
      type="button"
      role="switch"
      aria-checked={isChecked}
      aria-label={label}
      disabled={disabled}
      onClick={handleClick}
    >
      <span />
    </button>
  );
}

export function SegmentControl({
  items,
  active,
  onChange
}: {
  items: string[];
  active: string;
  onChange?: (item: string) => void;
}) {
  const [localActive, setLocalActive] = useState(active);
  const currentActive = onChange ? active : localActive;

  return (
    <div className="segment-control">
      {items.map((item) => (
        <button
          className={item === currentActive ? "is-active" : ""}
          type="button"
          key={item}
          onClick={() => {
            setLocalActive(item);
            onChange?.(item);
          }}
        >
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

export function PromptBox({
  value,
  onChange,
  onSubmit,
  onAttach,
  placeholder = "Describe what this print is for..."
}: {
  value: string;
  onChange: (value: string) => void;
  onSubmit: () => void;
  onAttach?: () => void;
  placeholder?: string;
}) {
  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    onSubmit();
  }

  return (
    <form className="prompt-box" onSubmit={handleSubmit}>
      <button type="button" aria-label="Print goals and options" onClick={onAttach}>+</button>
      <input
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        aria-label="Describe what this print is for"
        maxLength={16000}
      />
      <button type="submit" aria-label="Send mock prompt" disabled={!value.trim()}>
        <SendHorizontal size={15} />
      </button>
    </form>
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
