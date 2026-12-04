# Frontend Skill Plan

Reference list: `installed_skills_sorted.md` (2368 installed skills).
Scope: Vite + React frontend (`frontend/`). Skills are loaded selectively per task—never all at once.

---

## Mandatory Skills & Precedence

1. **`ui-ux-pro-max`** *(Precedence #1)*
   - **When to use:** Sets the initial design system (colors, typography, spacing) for new pages and components.
2. **`design-taste-frontend`** *(Taste skill — Precedence #2)*
   - **When to use:** Guides layout and motion while building components and pages.
3. **`impeccable`** *(Precedence #3)*
   - **When to use:** Single audit pass at the end. **Do not load until the UI is working.**

**Conflict Resolution Rule:** If two mandatory skills conflict, the earlier one in precedence order wins (`ui-ux-pro-max` > `design-taste-frontend` > `impeccable`).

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

*(Note: `plotly` was dropped from the shortlist and will only be added if the problem statement requires a chart.)*

---

## Re-Check Plan

Tomorrow, once the build plan and `API_CONTRACT.md` are shared, this shortlist will be re-checked against the actual problem requirements and any additions or removals will be reported before implementation.
