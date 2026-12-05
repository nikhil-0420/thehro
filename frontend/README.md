# Fraud Shield Frontend

Vite + React frontend scaffold for **PromptWars x Quad AI** (Theme: Fraud Shield).

## Prerequisites

- Node.js (v20+ recommended)
- npm

## Setup

```powershell
cd frontend
Copy-Item .env.example .env
npm install
```

## Run Commands (PowerShell 5.1)

Start the development server on `http://localhost:5173`:

```powershell
cd frontend
npm run dev
```

Build for production:

```powershell
cd frontend
npm run build
```

Run linter:

```powershell
cd frontend
npm run lint
```

## Environment Variables

- `VITE_API_URL` — Backend API base URL (default: `http://localhost:8000`)
- `VITE_USE_MOCK` — Set to `true` to use local mock payloads from `src/api/mockData.js` (default: `false`)
