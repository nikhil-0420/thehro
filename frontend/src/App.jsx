import { API_BASE_URL, USE_MOCK } from './api/index.js';
import { EmptyState, LayoutShell } from './components/index.js';

export function App() {
  return (
    <LayoutShell>
      <section className="placeholder-panel">
        <h1 className="page-title">Workspace Ready</h1>
        <p className="page-subtitle">
          Frontend scaffold is configured. Awaiting <code>API_CONTRACT.md</code> and feature build plan.
        </p>

        <dl className="meta-list">
          <div className="meta-item">
            <dt>API Base URL</dt>
            <dd><code>{API_BASE_URL}</code></dd>
          </div>
          <div className="meta-item">
            <dt>Mock Mode</dt>
            <dd><code>{USE_MOCK ? 'enabled' : 'disabled'}</code></dd>
          </div>
        </dl>

        <EmptyState
          title="No active modules yet"
          description="Reusable layout, API client, and state components are ready for implementation."
        />
      </section>
    </LayoutShell>
  );
}

export default App;
