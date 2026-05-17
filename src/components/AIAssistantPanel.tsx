import { Bot, CheckCircle2, Cpu, Sparkles } from "lucide-react";
import { assistantMessages, pages, setupChecklist } from "../data/mock";
import type { PageId } from "../types";
import { ChecklistItem, PromptBox, StatusChip } from "./controls";

export function AIAssistantPanel({
  activePage,
  onNavigate
}: {
  activePage: PageId;
  onNavigate: (page: PageId) => void;
}) {
  const activePageMeta = pages.find((page) => page.id === activePage) ?? pages[0];
  const essentials = setupChecklist.filter((item) => ["Model file", "Printer profile", "Print purpose"].includes(item.label));

  return (
    <aside className="ai-panel">
      <div className="ai-panel__top">
        <div className="ai-orb">
          <Bot size={28} />
        </div>
        <div>
          <h1>AutoSlicer AI</h1>
          <p>Local mock assistant for Orca-ready print setup</p>
        </div>
      </div>

      <div className="ai-status-strip">
        <StatusChip tone="ai">
          <Cpu size={12} />
          MockProvider
        </StatusChip>
        <StatusChip tone="ok">
          <CheckCircle2 size={12} />
          No API calls
        </StatusChip>
      </div>

      <section className="ai-section ai-section--intent">
        <div className="ai-section__title">
          <h2>What are you printing?</h2>
          <small>{activePageMeta.label}</small>
        </div>
        <p className="guide-copy">Tell AutoSlicer what the part needs to do. The app will choose safe test settings around your goal.</p>
        <div className="quick-chip-row">
          <span>Functional part</span>
          <span>Low warp</span>
        </div>
      </section>

      <section className="ai-section">
        <h2>Required information</h2>
        <div className="checklist">
          {essentials.map((item) => (
            <ChecklistItem key={item.label} {...item} />
          ))}
        </div>
      </section>

      <section className="ai-section">
        <h2>Optimization mode</h2>
        <div className="mode-chip-grid mode-chip-grid--simple">
          <span className="is-active">
            <Sparkles size={13} />
            Balanced
          </span>
          <small>Good first choice for most prints.</small>
        </div>
      </section>

      <section className="assistant-state">
        <strong>{assistantMessages[0].role}</strong>
        <p>{assistantMessages[0].text}</p>
      </section>

      <details className="advanced-nav">
        <summary>Advanced pages</summary>
        <div>
          {pages.map((page) => (
              <button
                className={page.id === activePage ? "is-active" : ""}
                type="button"
                key={page.id}
                onClick={() => onNavigate(page.id)}
              >
                {page.shortLabel}
              </button>
            ))}
        </div>
      </details>

      <div className="ai-panel__prompt">
        <PromptBox />
      </div>
    </aside>
  );
}
