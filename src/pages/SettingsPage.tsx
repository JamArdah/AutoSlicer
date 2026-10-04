import { useState, type ReactNode } from 'react';
import { OrcaSetupPanel } from '../components/OrcaSetupPanel';
import { ManualOverridesEditor } from '../components/ManualOverridesEditor';
import { RecommendationReview } from '../components/RecommendationReview';
import { RegistryPanel } from '../components/RegistryPanel';
import { useLocalData, PrivacyControls } from '../components/LocalDataContext';
import { LocalLessons } from '../components/LocalLibrary';
import { downloadLocal } from '../lib/localData';
import { settingsCategories, settingsOptimizationGoals, settingsRoutingGroups } from '../data/mock';
import type { AppTheme } from '../types';
type Section = typeof settingsCategories[number]['id'];
function Card({ title, children }: { title: string; children: ReactNode }) {
  return <section className="settings-card"><h4>{title}</h4><div className="settings-card__body">{children}</div></section>;
}
export function SettingsPage({ theme, onThemeChange }: { theme: AppTheme; onThemeChange: (theme: AppTheme) => void }) {
  const [active, setActive] = useState<Section>('general');
  const { preferences: p, updatePreferences, records, remove } = useLocalData();
  const [status, setStatus] = useState('');
  async function clear(kind: 'history' | 'recent' | 'lesson') {
    if (!window.confirm(`Delete all local ${kind} records and their stored files?`)) return;
    try { for (const r of records.filter(r => r.kind === kind)) await remove(r.id); setStatus('Local records deleted.'); } catch (e) { setStatus(String(e)); }
  }
  let content: ReactNode;
  switch (active) {
    case 'orca': content = <OrcaSetupPanel/>; break;
    case 'privacy-data': content = <Card title="Privacy & AI Data Use"><PrivacyControls/></Card>; break;
    case 'manual-overrides': content = <><Card title="Exact Manual Overrides"><ManualOverridesEditor/></Card><Card title="Offline recommendation review"><RecommendationReview/></Card></>; break;
    case 'optimization-defaults': content = <><Card title="Default goals"><div className="settings-toggle-grid">{settingsOptimizationGoals.map(goal => <label key={goal}><input type="checkbox" checked={p.defaultGoals.includes(goal)} onChange={e => updatePreferences({ defaultGoals: e.target.checked ? [...p.defaultGoals, goal] : p.defaultGoals.filter(x => x !== goal) })}/>{goal}</label>)}</div></Card>
      <Card title="Default choices"><label><input type="checkbox" checked={p.defaultDeep} onChange={e => updatePreferences({ defaultDeep: e.target.checked })}/>Use Deep offline review for new projects</label><p>Defaults apply to new model imports. Saved project choices and exact Manual Overrides are retained.</p></Card></>; break;
    case 'history-feedback': content = <><Card title="Recovery and local history"><label><input type="checkbox" checked={p.autosave} onChange={e => updatePreferences({ autosave: e.target.checked })}/>Autosave unsaved work to a separate local recovery copy</label><p>Exports, reports, feedback, and optional photos stay on this device. Recovery never overwrites your saved project file.</p>
      <div className="settings-action-row"><button onClick={() => { void clear('history'); }}>Clear local history</button><button onClick={() => { void clear('recent'); }}>Clear recent projects</button><button onClick={() => { void clear('lesson'); }}>Clear local lessons</button><button onClick={() => downloadLocal(new TextEncoder().encode(JSON.stringify(records.filter(r => r.kind === 'history'), null, 2)), 'autoslicer-history.json', 'application/json')}>Export history metadata</button></div>{status && <p role="status">{status}</p>}</Card><Card title="Local lessons"><LocalLessons/></Card></>; break;
    case 'advanced': content = <><Card title="Registry manager"><RegistryPanel/></Card><Card title="MVP boundaries"><p>Cloud uploads, API key storage, billing, and printer communication are disabled. Export supports one plate, one nozzle, and one filament. The full setting registry has not been supplied.</p></Card></>; break;
    case 'ai-routing': content = <><Card title="AI mode"><p>Offline MockProvider only. Managed cloud, Bring Your Own Key, and future local model providers are unavailable placeholders.</p></Card><Card title="Future routing placeholders">{settingsRoutingGroups.map(group => <section key={group.title}><h4>{group.title}</h4>{group.rows.map(([label, value]) => <p key={label}>{label}: {value}</p>)}</section>)}</Card></>; break;
    case 'credits': content = <Card title="AutoSlicer Credits"><p>Billing and credits are placeholders. No prices, final credit allowance, or usage balance have been assigned. No payment processing is connected.</p><p>Future plan placeholders: Free Trial, Basic, Pro, Max; monthly allowance and extra credit packs.</p></Card>; break;
    default: content = <><Card title="Appearance"><label>Theme<select value={theme} onChange={e => onThemeChange(e.target.value === 'light' ? 'light' : 'dark')}><option value="dark">Dark</option><option value="light">Light</option></select></label><button onClick={() => onThemeChange('dark')}>Reset appearance</button></Card><Card title="Project safety"><p>Use File → Save As to choose a destination. Unsaved changes require Save, Discard, or Cancel before replacing work. Reopened local snapshots require Save As to protect the original file.</p></Card></>;
  }
  return <section className="settings-workspace" aria-label="Settings workspace"><header className="settings-workspace__header"><h2>Settings</h2><p>Local preferences, privacy, and offline workflow.</p></header><div className="settings-page"><nav className="settings-page__nav" aria-label="Settings categories">{settingsCategories.map(category => <button key={category.id} className={active === category.id ? 'is-active' : ''} onClick={() => setActive(category.id)}>{category.label}</button>)}</nav><div className="settings-page__content"><header className="settings-section-heading"><h3>{settingsCategories.find(c => c.id === active)?.label}</h3></header>{content}</div></div></section>;
}
import { useEffect, useRef, useState, type ReactNode } from "react";
import { AlertTriangle, FolderOpen, Lock, RotateCcw } from "lucide-react";
import { CompactTable, DataRow, LockNote, SelectField, SegmentControl, Toggle } from "../components/controls";
import { useMockUI } from "../components/MockUI";
import { OrcaSetupPanel } from "../components/OrcaSetupPanel";
import { ManualOverridesEditor } from '../components/ManualOverridesEditor';
import { RecommendationReview } from '../components/RecommendationReview';
import {
  settingsCategories,
  settingsCreditUsageColumns,
  settingsCreditUsageRows,
  settingsOptimizationGoals,
  settingsPrivacyStatus,
  settingsRoutingGroups,
  settingsSelectOptions
} from "../data/mock";
import type { AppTheme } from "../types";

type SettingsSectionId = (typeof settingsCategories)[number]["id"];

export function SettingsPage({ theme, onThemeChange }: { theme: AppTheme; onThemeChange: (theme: AppTheme) => void }) {
  const [activeSection, setActiveSection] = useState<SettingsSectionId>("general");
  const activeCategory = settingsCategories.find((category) => category.id === activeSection) ?? settingsCategories[0];
  const navRefs = useRef<Partial<Record<SettingsSectionId, HTMLButtonElement | null>>>({});
  const [indicator, setIndicator] = useState({ top: 0, left: 0, width: 0, height: 0, ready: false });

  useEffect(() => {
    const updateIndicator = () => {
      const activeButton = navRefs.current[activeSection];

      if (!activeButton) {
        setIndicator((current) => ({ ...current, ready: true, height: 0 }));
        return;
      }

      setIndicator({
        top: activeButton.offsetTop,
        left: activeButton.offsetLeft,
        width: activeButton.offsetWidth,
        height: activeButton.offsetHeight,
        ready: true
      });
    };

    updateIndicator();

    window.addEventListener("resize", updateIndicator);
    return () => window.removeEventListener("resize", updateIndicator);
  }, [activeSection]);

  return (
    <section className="settings-workspace" aria-label="Settings workspace">
      <header className="settings-workspace__header">
        <h2>Settings</h2>
        <p>Configure AutoSlicer behavior, privacy, AI mode, and advanced options.</p>
      </header>
      <div className="settings-page">
        <nav className="settings-page__nav" aria-label="Settings categories">
          <span
            className={`settings-page__nav-indicator ${indicator.ready ? "is-ready" : ""}`}
            style={{
              transform: `translate(${indicator.left}px, ${indicator.top}px)`,
              width: indicator.width,
              height: indicator.height
            }}
            aria-hidden="true"
          />
          {settingsCategories.map((category) => (
            <button
              ref={(element) => {
                navRefs.current[category.id] = element;
              }}
              className={category.id === activeSection ? "is-active" : ""}
              type="button"
              key={category.id}
              onClick={() => setActiveSection(category.id)}
            >
              {category.label}
            </button>
          ))}
        </nav>
        <div className="settings-page__content" aria-live="polite">
          <header className="settings-section-heading">
            <h3>{activeCategory.label}</h3>
          </header>
          {renderSection(activeSection, theme, onThemeChange)}
        </div>
      </div>
    </section>
  );
}

function renderSection(section: SettingsSectionId, theme: AppTheme, onThemeChange: (theme: AppTheme) => void) {
  switch (section) {
    case "orca":
      return <OrcaSetupPanel />;
    case "ai-routing":
      return <AIRoutingSettings />;
    case "credits":
      return <CreditsSettings />;
    case "privacy-data":
      return <PrivacySettings />;
    case "manual-overrides":
      return <ManualOverrideSettings />;
    case "optimization-defaults":
      return <OptimizationDefaultSettings />;
    case "history-feedback":
      return <HistoryFeedbackSettings />;
    case "advanced":
      return <AdvancedSettings />;
    case "general":
    default:
      return <GeneralSettings theme={theme} onThemeChange={onThemeChange} />;
  }
}

function GeneralSettings({ theme, onThemeChange }: { theme: AppTheme; onThemeChange: (theme: AppTheme) => void }) {
  const { showToast } = useMockUI();

  return (
    <>
      <SettingsCard title="Startup and projects">
        <SettingRow label="Dark mode" description="Switch between the dark desktop theme and the lighter UI theme.">
          <SelectField
            value={theme}
            options={settingsSelectOptions.theme}
            onChange={(value) => onThemeChange(value === "light" ? "light" : "dark")}
          />
        </SettingRow>
        <SettingRow label="Default project save location" description="Mock folder used for generated project files.">
          <InlineAction value="%USERPROFILE%\\Documents\\AutoSlicer Projects" label="Change Folder" icon={<FolderOpen size={14} />} />
        </SettingRow>
        <SettingRow label="Show beginner tips" description="Keep short guidance visible while learning the app.">
          <Toggle checked />
        </SettingRow>
        <SettingRow label="Show advanced features" description="Reveal advanced controls outside the main workspace.">
          <Toggle />
        </SettingRow>
      </SettingsCard>
      <SettingsCard title="Safety confirmations">
        <SettingRow label="Confirm before replacing a model" description="Ask before the current model is swapped.">
          <Toggle checked />
        </SettingRow>
        <SettingRow label="Confirm before clearing project" description="Ask before removing current project setup.">
          <Toggle checked />
        </SettingRow>
        <SettingRow label="Reset app walkthrough" description="Show first-run guidance again.">
          <MockButton icon={<RotateCcw size={14} />}>Reset walkthrough</MockButton>
        </SettingRow>
        <SettingRow label="Reset appearance" description="Restore the default dark desktop theme.">
          <MockButton
            onClick={() => {
              onThemeChange("dark");
              showToast("Appearance reset to Dark.", "ok");
            }}
          >
            Reset appearance
          </MockButton>
        </SettingRow>
      </SettingsCard>
    </>
  );
}

function AIRoutingSettings() {
  return (
    <>
      <SettingsCard title="AI mode">
        <SettingRow label="AI mode" description="MVP uses local mock recommendations only.">
          <SelectField value="mock" options={settingsSelectOptions.aiMode} />
        </SettingRow>
        <SettingsNote tone="ai">MockProvider is active. No real API calls are made.</SettingsNote>
      </SettingsCard>
      <SettingsCard title="Model routing placeholders">
        <div className="settings-routing-grid">
          {settingsRoutingGroups.map((group) => (
            <div className="settings-routing-group" key={group.title}>
              <h4>{group.title}</h4>
              {group.rows.map(([label, value]) => (
                <DataRow label={label} value={value} key={`${group.title}-${label}`} />
              ))}
            </div>
          ))}
        </div>
      </SettingsCard>
      <SettingsCard title="Confirmations and API keys">
        <SettingRow label="Require confirmation before Deep Pass" description="Warn before higher-effort optimization.">
          <Toggle checked />
        </SettingRow>
        <SettingRow label="Require confirmation before Premium Deep Pass" description="Warn before premium placeholder routing.">
          <Toggle checked />
        </SettingRow>
        <SettingRow label="Require confirmation before photo analysis" description="Photo analysis is disabled unless confirmed later.">
          <Toggle checked />
        </SettingRow>
        <SettingRow label="Require confirmation before full model cloud analysis" description="Cloud model analysis is not active in MVP.">
          <Toggle checked />
        </SettingRow>
        <DisabledField title="Bring Your Own API Key" value="Secure API key storage is not implemented in MVP. Keys are not saved." />
      </SettingsCard>
    </>
  );
}

function CreditsSettings() {
  return (
    <>
      <SettingsCard title="Credits">
        <SettingRow label="Current mode" description="No real billing provider is connected.">
          <ReadonlyValue>Mock credits only</ReadonlyValue>
        </SettingRow>
        <SettingRow label="Mock credit balance" description="Placeholder balance used for UI testing.">
          <ReadonlyValue>10,000 AutoSlicer Credits</ReadonlyValue>
        </SettingRow>
        <SettingRow label="Monthly plan placeholder" description="Plans are not active subscriptions.">
          <SelectField value="pro" options={settingsSelectOptions.plan} />
        </SettingRow>
        <SettingsNote>AutoSlicer Credits are placeholders in the MVP. No real billing is active.</SettingsNote>
      </SettingsCard>
      <SettingsCard title="Usage controls">
        <SettingRow label="Estimated credit warning threshold" description="Show a warning above this mock estimate.">
          <SelectField value="1000" options={settingsSelectOptions.creditWarning} />
        </SettingRow>
        <SettingRow label="Show advanced token details" description="Expose future token estimates in reports.">
          <Toggle />
        </SettingRow>
        <SettingRow label="Require confirmation before high-cost actions" description="Ask before expensive placeholder actions.">
          <Toggle checked />
        </SettingRow>
        <CompactTable columns={settingsCreditUsageColumns} rows={settingsCreditUsageRows} />
      </SettingsCard>
    </>
  );
}

function PrivacySettings() {
  return (
    <>
      <SettingsCard title="AI data use">
        <SettingRow label="Model Analysis Mode" description="Controls what may be sent when real cloud AI is enabled later.">
          <SelectField value="full" options={settingsSelectOptions.modelAnalysis} />
        </SettingRow>
        <SettingsNote>Text Summary Only keeps the full model file local and sends only a geometry summary when real cloud AI is enabled.</SettingsNote>
        <SettingRow label="Analyze uploaded feedback photos with AI" description="Optional future photo analysis. Off by default.">
          <Toggle />
        </SettingRow>
        <SettingRow label="Share anonymous AI logic errors" description="Future diagnostic sharing. Off by default.">
          <Toggle />
        </SettingRow>
        <SettingRow label="Share anonymous feedback to improve AutoSlicer" description="Future opt-in feedback sharing. Off by default.">
          <Toggle />
        </SettingRow>
        <SettingRow label="Local-only feedback learning" description="Keep feedback learning on this device.">
          <Toggle checked />
        </SettingRow>
      </SettingsCard>
      <SettingsCard title="Agreement">
        {settingsPrivacyStatus.map(([label, value]) => (
          <DataRow label={label} value={value} key={label} />
        ))}
        <SettingRow label="Privacy & AI Data Use Policy" description="Review the current policy placeholder.">
          <MockButton>Review policy</MockButton>
        </SettingRow>
      </SettingsCard>
    </>
  );
}

function ManualOverrideSettings() {
  return <><SettingsCard title="Validated Manual Overrides"><ManualOverridesEditor/></SettingsCard>
    <SettingsCard title="Offline recommendation review"><RecommendationReview/></SettingsCard></>;
}

function OptimizationDefaultSettings() {
  return (
    <>
      <SettingsCard title="Default goals">
        <div className="settings-toggle-grid">
          {settingsOptimizationGoals.map((goal, index) => (
            <span key={goal}>
              {goal}
              <Toggle checked={index === 1 || index === 2 || index === 7} />
            </span>
          ))}
        </div>
      </SettingsCard>
      <SettingsCard title="Default choices">
        <SettingRow label="Default optimization depth" description="Controls the normal amount of AI effort.">
          <SelectField value="standard" options={settingsSelectOptions.optimizationDepth} />
        </SettingRow>
        <SettingRow label="Default orientation behavior" description="Controls whether AI may change model orientation.">
          <SelectField value="ask" options={settingsSelectOptions.orientation} />
        </SettingRow>
        <SettingRow label="Default support behavior" description="Controls how support decisions start.">
          <SelectField value="ask" options={settingsSelectOptions.support} />
        </SettingRow>
        <SettingRow label="Conflict behavior" description="Controls how competing goals are handled.">
          <SelectField value="balanced" options={settingsSelectOptions.conflict} />
        </SettingRow>
      </SettingsCard>
    </>
  );
}

function HistoryFeedbackSettings() {
  return (
    <>
      <SettingsCard title="History">
        <SettingRow label="Save generated projects to History" description="Keep local project records visible in History.">
          <Toggle checked />
        </SettingRow>
        <SettingRow label="Save optimization reports" description="Store future generated reports locally.">
          <Toggle checked />
        </SettingRow>
        <SettingRow label="Save setting decision logs" description="Keep future AI setting rationale for review.">
          <Toggle />
        </SettingRow>
        <SettingRow label="Save local learned preferences" description="Keep lessons learned from local feedback.">
          <Toggle checked />
        </SettingRow>
      </SettingsCard>
      <SettingsCard title="Feedback">
        <SettingRow label="Ask for feedback after opening generated 3MF" description="Prompt for print results after export.">
          <Toggle checked />
        </SettingRow>
        <SettingRow label="Default feedback privacy" description="Choose how feedback should be handled later.">
          <SelectField value="local" options={settingsSelectOptions.feedbackPrivacy} />
        </SettingRow>
        <div className="settings-action-row">
          <MockButton tone="caution">Clear local history</MockButton>
          <MockButton>Export history</MockButton>
          <MockButton tone="caution">Clear learned preferences</MockButton>
        </div>
      </SettingsCard>
    </>
  );
}

function AdvancedSettings() {
  return (
    <>
      <SettingsCard title="Advanced / Developer">
        <SettingsNote tone="warn">Advanced settings are for development and debugging. Most users should not need these.</SettingsNote>
        <SettingRow label="Enable developer diagnostics" description="Show internal diagnostic placeholders.">
          <Toggle />
        </SettingRow>
        <SettingRow label="Show mock provider responses" description="Display raw MockProvider response previews.">
          <Toggle />
        </SettingRow>
        <SettingRow label="Show setting decision JSON" description="Display future structured recommendation JSON.">
          <Toggle />
        </SettingRow>
        <SettingRow label="Show registry validation details" description="Future registry validation output.">
          <Toggle />
        </SettingRow>
        <SettingRow label="Enable experimental 3MF generator" description="Placeholder only. No real generation is active.">
          <Toggle />
        </SettingRow>
        <DisabledField title="Enable full model upload path" value="Disabled placeholder. Cloud uploads are not implemented." />
      </SettingsCard>
      <SettingsCard title="Debug actions">
        <div className="settings-action-row">
          <MockButton tone="danger">Reset all app data</MockButton>
          <MockButton>Export debug bundle</MockButton>
        </div>
      </SettingsCard>
    </>
  );
}

function SettingsCard({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="settings-card">
      <h4>{title}</h4>
      <div className="settings-card__body">{children}</div>
    </section>
  );
}

function SettingRow({ label, description, children }: { label: string; description: string; children: ReactNode }) {
  return (
    <div className="setting-row">
      <div>
        <strong>{label}</strong>
        <span>{description}</span>
      </div>
      <div className="setting-row__control">{children}</div>
    </div>
  );
}

function MockButton({
  children,
  icon,
  tone = "default",
  onClick
}: {
  children: ReactNode;
  icon?: ReactNode;
  tone?: "default" | "caution" | "danger";
  onClick?: () => void;
}) {
  const { showToast, openModal, confirm } = useMockUI();
  const label = typeof children === "string" ? children : "Mock action";

  function handleClick() {
    if (onClick) {
      onClick();
      return;
    }

    if (label.toLowerCase().includes("clear") || label.toLowerCase().includes("reset")) {
      confirm(label, <p>{label} is a mock confirmation. No app data will be changed permanently.</p>, () =>
        showToast(`${label} confirmed in mock mode.`, "ok")
      );
      return;
    }

    if (label.toLowerCase().includes("policy")) {
      openModal({
        title: "Privacy & AI Data Use Policy",
        body: (
          <div className="mock-policy-copy">
            <p>Phase 1 policy preview: AutoSlicer does not upload models, photos, prompts, settings, API keys, or feedback.</p>
            <p>MockProvider is active, so no real AI provider receives data. Future cloud analysis will require explicit consent.</p>
            <p>Text Summary Only will keep model files local and send only a geometry summary when real cloud AI is enabled later.</p>
          </div>
        )
      });
      return;
    }

    showToast(`${label} is placeholder-only in Phase 1.`, "info");
  }

  return (
    <button className={`settings-button settings-button--${tone}`} type="button" onClick={handleClick}>
      {icon}
      <span>{children}</span>
    </button>
  );
}

function InlineAction({ value, label, icon }: { value: string; label: string; icon?: ReactNode }) {
  return (
    <div className="settings-inline-action">
      <span>{value}</span>
      <MockButton icon={icon}>{label}</MockButton>
    </div>
  );
}

function ReadonlyValue({ children, locked = false }: { children: ReactNode; locked?: boolean }) {
  return (
    <span className="settings-readonly-value">
      {locked ? <Lock size={13} /> : null}
      {children}
    </span>
  );
}

function DisabledField({ title, value }: { title: string; value: string }) {
  return (
    <div className="settings-disabled-field" aria-disabled="true">
      <strong>{title}</strong>
      <span>{value}</span>
    </div>
  );
}

function SettingsNote({ children, tone = "default" }: { children: ReactNode; tone?: "default" | "warn" | "ai" }) {
  const Icon = tone === "warn" ? AlertTriangle : null;

  return (
    <div className={`settings-note settings-note--${tone}`}>
      {Icon ? <Icon size={14} /> : null}
      <span>{children}</span>
    </div>
  );
}

function StatGrid({ items }: { items: string[][] }) {
  return (
    <div className="settings-stat-grid">
      {items.map(([label, value]) => (
        <div key={label}>
          <strong>{value}</strong>
          <span>{label}</span>
        </div>
      ))}
    </div>
  );
}
