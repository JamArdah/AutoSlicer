import type { PageDefinition, PageId } from "../types";

export function SideRail({
  pages,
  activePage,
  onNavigate
}: {
  pages: PageDefinition[];
  activePage: PageId;
  onNavigate: (page: PageId) => void;
}) {
  return (
    <nav className="side-rail" aria-label="AutoSlicer sections">
      <div className="side-rail__brand">
        <div className="side-rail__mark">AS</div>
      </div>
      <div className="side-rail__nav">
        {pages.map((page) => {
          const Icon = page.icon;
          return (
            <button
              key={page.id}
              className={`side-rail__item ${page.id === activePage ? "side-rail__item--active" : ""}`}
              type="button"
              aria-label={page.label}
              title={page.label}
              onClick={() => onNavigate(page.id)}
            >
              <Icon size={19} />
            </button>
          );
        })}
      </div>
      <div className="side-rail__footer" title="Mock-only local session">M1</div>
    </nav>
  );
}
