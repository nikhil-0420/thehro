/**
 * Minimal application layout shell.
 */
export function LayoutShell({ title = 'Fraud Shield', subtitle = 'PromptWars x Quad AI', children }) {
  return (
    <div className="app-shell">
      <header className="app-header">
        <div className="app-header__inner">
          <div className="app-brand">
            <span className="app-brand__title">{title}</span>
            {subtitle ? <span className="app-brand__subtitle">{subtitle}</span> : null}
          </div>
          <nav className="app-nav" aria-label="Primary">
            {/* Navigation links will be added once routes are defined */}
          </nav>
        </div>
      </header>

      <main className="app-main">
        <div className="app-container">{children}</div>
      </main>

      <footer className="app-footer">
        <div className="app-container">
          <span>Fraud Shield &middot; Setup Shell</span>
        </div>
      </footer>
    </div>
  );
}
