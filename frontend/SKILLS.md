# Frontend Skill Plan

Reference list: `installed_skills_sorted.md` (2368 installed skills).
Scope: Vite + React frontend (`frontend/`). Skills are loaded selectively per task—never all at once.

---

## Mandatory Skills & Precedence

1. **`ui-ux-pro-max`** *(Default — Precedence #1)*
   - **Load when:** Starting the UI to set the initial design system (colors, typography, spacing).
2. **`design-taste-frontend`** *(Default, Taste skill — Precedence #2)*
   - **Load when:** Building pages and components to enforce responsive layout, calibrated color, and motion restraint.
3. **`impeccable`** *(Single end-pass — Precedence #3)*
   - **Load when:** Running a single audit/polish pass at the end **after the UI is working**. Do not load earlier.

**Conflict Resolution Rule:** If two mandatory skills conflict, the earlier one in precedence order wins (`ui-ux-pro-max` > `design-taste-frontend` > `impeccable`).

---

## Shortlisted Skills by Category (17 Shortlisted / 20 Total)

### 1. React Architecture & API Integration
- **`react-patterns`** *(Default)* — Load when structuring React components, custom hooks, and state composition.
- **`react-ui-patterns`** *(Default)* — Load when wiring async data fetching, loading states, and error handling in components.
- **`frontend-api-integration-patterns`** *(Default)* — Load when implementing `src/api/` endpoints from `API_CONTRACT.md` (cancellation, race-condition safety, retries).
- **`frontend-data-contracts`** *(If needed)* — Load when API payloads have complex nested schemas or require strict boundary validation.

### 2. Forms, Validation & File/Audio Upload
- **`ux-feedback`** *(Default)* — Load when designing loading, success, error, and empty states for forms, submissions, and interactive flows.
- **`formik-patterns`** *(If needed)* — Load if the problem requires multi-field or complex validated forms.
- **`file-uploads`** *(If needed)* — Load if the problem requires file, image, document, or audio upload UI and multipart/presigned handling.

### 3. Dashboards, Data Display & Result/Alert UI
- **`kpi-dashboard-design`** *(If needed)* — Load if the problem includes a monitoring/analytics dashboard, risk overview, or KPI summary cards.
- **`claude-d3js-skill`** *(If needed)* — Load if custom interactive visualizations, timelines, or network/entity graphs are needed.
- **`plotly`** *(If needed)* — Load if standard interactive charts (bar, line, scatter, distribution) are needed for dashboard metrics.

### 4. Trust, Safety & Security-Warning UX
- **`frontend-security-coder`** *(Default)* — Load when rendering untrusted user/scam content (messages, URLs, transcripts) to prevent XSS and unsafe HTML rendering.
- **`trust-calibrator`** *(If needed)* — Load when designing AI confidence scores, risk verdicts, or scam-warning UI so users neither over-trust nor ignore alerts.

### 5. Accessibility, Responsive Layout & Motion
- **`fixing-accessibility`** *(Default)* — Load when auditing or fixing ARIA labels, keyboard navigation, focus management, contrast, and form error announcements.
- **`tailwind-design-system`** *(If needed)* — Load if Tailwind CSS is added for responsive layout, tokens, and component variants.
- **`emil-design-eng`** *(If needed)* — Load when adding restrained, purposeful micro-interactions or transitions (kept minimal per `design-taste-frontend`).

### 6. Demo Polish & Fast Debugging
- **`baseline-ui`** *(Default)* — Load during final layout, spacing, and typography cleanup before the demo.
- **`systematic-debugging`** *(Default)* — Load when hitting a non-obvious runtime bug, CORS/API mismatch, or state issue during the sprint.

---

## Re-Check Plan

Tomorrow, once the build plan and `API_CONTRACT.md` are shared, this shortlist will be re-checked against the actual problem requirements and any additions or removals will be reported before implementation.
