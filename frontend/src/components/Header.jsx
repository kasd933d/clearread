function Logo() {
  return (
    <svg
      width="32"
      height="32"
      viewBox="0 0 36 36"
      aria-hidden="true"
      focusable="false"
      className="shrink-0 text-primary"
    >
      <g stroke="currentColor" strokeWidth="3" strokeLinecap="round" fill="none">
        <path d="M4 8h18M4 15h13M4 22h9" />
        <circle cx="24" cy="20" r="7" fill="var(--color-surface)" />
        <path d="M29 25.5l4.5 4.5" />
      </g>
    </svg>
  );
}

export default function Header({ historyRef, historyOpen, onHistoryClick, toolbarOpen, onToolbarToggle }) {
  return (
    <header className="border-b border-border bg-surface">
      <div className="mx-auto flex max-w-screen-2xl flex-wrap items-center justify-between gap-x-6 gap-y-2 px-6 py-4">
        <div className="flex flex-wrap items-baseline gap-x-4">
          <h1 className="flex items-center gap-3 text-2xl font-bold tracking-tight">
            <Logo />
            <span className="display">ClearRead</span>
          </h1>
          <p className="text-ink-muted text-sm">Understand anything.</p>
        </div>
        <nav aria-label="Main" className="flex flex-wrap gap-3">
          <button
            ref={historyRef}
            type="button"
            className="btn btn-secondary"
            aria-haspopup="dialog"
            aria-expanded={historyOpen}
            onClick={onHistoryClick}
          >
            History
          </button>
          <button
            type="button"
            className="btn btn-secondary"
            aria-expanded={toolbarOpen}
            aria-controls="accessibility-toolbar"
            onClick={onToolbarToggle}
          >
            Accessibility
          </button>
        </nav>
      </div>
    </header>
  );
}
