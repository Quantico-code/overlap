export function TopBar({
  onOpenShortcuts,
  onReset,
}: {
  onOpenShortcuts: () => void;
  onReset: () => void;
}) {
  return (
    <header className="topbar w-full">
      <div className="topbar-inner">
        <div className="logo" aria-label="Overlap">
          <span className="logo-dot" aria-hidden="true" />
          <span className="logo-text">Overlap</span>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            className="topbar-icon-btn"
            aria-label="Keyboard shortcuts"
            onClick={onOpenShortcuts}
          >
            ?
          </button>
          <button type="button" className="btn-ghost topbar-reset hidden sm:inline-flex" onClick={onReset}>
            Reset
          </button>
        </div>
      </div>
    </header>
  );
}
