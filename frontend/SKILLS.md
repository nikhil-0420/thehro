# Frontend Skill Plan

Reference list: `installed_skills_sorted.md` (2368 installed skills).
Scope: Vite + React frontend (`frontend/`). Skills are loaded selectively per task—never all at once.

---

## Mandatory Skills

1. **`impeccable`** *(present in list)*
   - **When to use:** Critiquing, auditing, simplifying, hardening, and polishing the UI before demo.
2. **The Taste skill** *(missing from list)*
   - **Status:** No standalone `taste` skill exists in `installed_skills_sorted.md`. The closest matches in the list are `design-taste-frontend`, `gpt-taste`, and `stitch-design-taste`.
   - **Proposed mapping (awaiting confirmation):** `design-taste-frontend` — enforcing calibrated color, responsive layout, and motion discipline while building components and pages.
3. **`ui-ux-pro-max`** *(present in list)*
   - **When to use:** Establishing the initial color palette, typography, spacing, and overall UI/UX structure for new pages and components.

### Potential Overlaps & Conflicts (Require Your Decision Before Resolving)

1. **Design Direction & Aesthetics (`ui-ux-pro-max` vs. `design-taste-frontend` vs. `impeccable`):** `ui-ux-pro-max` offers broad palette/typography recommendations, while `design-taste-frontend` enforces strict, opinionated taste rules, and `impeccable` brings its own critique/redesign standards.
2. **Motion & Polish (`design-taste-frontend` vs. `impeccable`):** Both govern animation and polish and may disagree on expressive motion vs. restraint/simplification during a 3-hour hackathon.
3. **Question for you:**
   - Should we use `design-taste-frontend` as the "Taste" skill (since `taste` is not in the list)?
   - If the three mandatory skills conflict on layout, color, or motion, which precedence order should win? (e.g., `ui-ux-pro-max` for initial system -> `design-taste-frontend` for layout/motion rules -> `impeccable` for final audit/polish.)

---

## Shortlisted Skills (Vite + React)

1. **`react-patterns`**
   - **When to use:** Structuring React components, custom hooks, and clean composition as features are built.
2. **`react-ui-patterns`**
   - **When to use:** Wiring async data flows, loading indicators, and error boundaries in UI components.
3. **`frontend-api-integration-patterns`**
   - **When to use:** Implementing `src/api/` endpoints from `API_CONTRACT.md` with request cancellation and race-condition safety.
4. **`fixing-accessibility`**
   - **When to use:** Auditing and fixing ARIA labels, keyboard navigation, focus management, contrast, and form validation error announcements.
5. **`ux-feedback`**
   - **When to use:** Refining loading, success, error, and empty states across forms, submissions, and interactive flows.
6. **`plotly`**
   - **When to use:** Adding interactive charts or risk/analytics visualizations if the problem statement requires a dashboard.

---

## Re-Check Plan

Tomorrow, once the build plan and `API_CONTRACT.md` are shared, this shortlist will be re-checked against the actual problem requirements and any additions or removals will be reported before implementation.
