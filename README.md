# 🛑 thehro

### The Scam "Pause Button" for Scared, Non-Technical Users — Hybrid Deterministic Rules + Multimodal Gemini, Grounded in Exact Quotes

[![Live App](https://img.shields.io/badge/Live-Render-46E3B7?style=for-the-badge&logo=render&logoColor=white)](https://thehro-tro7.onrender.com)
[![API Health](https://img.shields.io/badge/API-Health-009688?style=for-the-badge&logo=fastapi&logoColor=white)](https://thehro-tro7.onrender.com/health)
[![AI Health](https://img.shields.io/badge/AI-Health-4285F4?style=for-the-badge&logo=google-gemini&logoColor=white)](https://thehro-tro7.onrender.com/health/ai)
[![Python](https://img.shields.io/badge/Python-3.12+-3776AB?style=for-the-badge&logo=python&logoColor=white)](https://www.python.org/)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.115-009688?style=for-the-badge&logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com/)
[![React](https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=black)](https://react.dev/)
[![Vite](https://img.shields.io/badge/Vite-8-646CFF?style=for-the-badge&logo=vite&logoColor=white)](https://vite.dev/)

[**Live App**](https://thehro-tro7.onrender.com) · [**API Health**](https://thehro-tro7.onrender.com/health) · [**AI Health**](https://thehro-tro7.onrender.com/health/ai) · [**API Docs**](https://thehro-tro7.onrender.com/docs)

> ⚠️ **Honest framing, up front:** `thehro` ("hold on") is a hackathon prototype built as an emergency pause button for scam pressure. It never declares a message "safe" — low-risk inputs return `unclear` with verification steps. It does not store user data, intercept live calls, or replace official reporting channels (`1930` and `cybercrime.gov.in`).

---

## 📌 Overview

Scams work by removing your pause: urgency, fake authority, fear, secrecy, and "stay on the video call." When someone is panicked, they do not need a technical security report — they need calm, plain-English clarity in seconds.

**thehro** accepts a pasted message, a screenshot, or a voice note / call recording (`message` or `on_call` context) and returns:

- A plain-English **verdict** (`scam_likely`, `suspicious`, or `unclear` — never `"safe"`) and `0–100` risk score
- The **pressure tactics** being used (`authority`, `fear`, `isolation`, `secrecy`, `urgency`, `payment_demand`, `too_good_to_be_true`)
- **Exact-substring evidence quotes** verified against `input_text` so the UI highlights suspicious phrases inline
- **Link risk checks** flagging lookalike bank/agency domains, suspicious TLDs, raw IPs, and URL shorteners
- **What to do right now** (always starting with hanging up when `context=on_call`), **what not to do**, **one calm sentence to say to the caller**, and a **WhatsApp-ready message** to alert a trusted contact
- **Static official help contacts** (`1930` National Cyber Crime Helpline and `https://cybercrime.gov.in`), written by backend code — never invented by the AI

---

## 🖥️ What's in the App

- **Home (`#/`)** — Paste up to `5000` characters (with one-tap Paste), upload a screenshot or voice note (validated client-side up to `8 MB`), or load 5 example scam scenarios (`Digital arrest`, `KYC / bank`, `Courier`, `Job offer`, `Family voice`). Includes an `A / A+` root text-size toggle for readability.
- **Result View** — Animated `VerdictRing`, engine badge (`gemini_rules` vs `rules_only`), optional `"Read aloud"` (`speechSynthesis`), numbered action steps, `"Say this"` prompt, WhatsApp alert button, inline evidence highlighting, `1930` report copy button, and a sticky mobile bar (`Call 1930` + `Alert someone you trust`).
- **On-a-Call Checklist (`#/on-call`)** — Client-only 4-question Yes/No flow with large `68px` buttons; 2+ `"Yes"` answers immediately show `"Hang up now."` with a `tel:1930` action.
- **Live Call Guard (`#/live`, Beta)** — Captures 10-second `MediaRecorder` audio segments one-at-a-time to `POST /api/analyze` (`context=on_call`), tracking max risk, recent transcript lines, and triggering a full-screen red alert + vibration at risk `>= 70` (with 5-minute auto-stop and fallback to `#/on-call` if mic is unavailable).
- **Get Help (`#/help`)** — Static emergency contacts (`1930`, `cybercrime.gov.in`, and bank card guidance).

---

## ✨ Features

| Feature | Description |
| --- | --- |
| ⚡ **Hybrid engine (`gemini_rules` + `rules_only`)** | Deterministic Indian scam rules (`rules.py`) run first and feed hints to Gemini (`gemini-3.5-flash-lite`) with structured JSON output. If Gemini fails or times out (`10s` text / `25s` file), the API returns `200` with `rules_only` |
| 🇮🇳 **Indian scam & language coverage** | Detects digital arrest (CBI/ED/police/TRAI), KYC/bank/OTP/UPI/AnyDesk scams, seized courier parcels, task-job/investment traps, family voice-clone emergencies, electricity cut threats, lottery fees, and loan-app extortion. Understands English, Hindi, and other Indian languages (including Hindi in Latin script) and always replies in simple English |
| 🖼️🎙️ **Multimodal uploads** | Accepts screenshots (`png`, `jpg`/`jpeg`, `webp`) and voice notes / call recordings (`mp3`, `wav`, `m4a`, `mp4`, `aac`, `ogg`, `oga`, `opus`, `webm`) up to `8 MB` via Gemini inline data |
| 🔍 **Verified evidence & no-"safe" guardrails** | Drops any model quote that is not an exact substring of `input_text`. Strips reassuring words (`safe`, `no scam`, `legitimate`, `genuine`, `nothing to worry`) across all output fields |
| 🔗 **Lookalike URL detection** | Extracts URLs from text or transcribed media and flags lookalike bank/agency domains, suspicious TLDs, shorteners, and raw IP links |
| 🔒 **Privacy-first & rate-limited** | Zero storage or logging of user content. Protected by an in-memory per-IP rate limit (`60` requests / `60s`, returning `429 RATE_LIMITED`) |

---

## 🏗️ Tech Stack

**Backend**
- Python 3.12+ · FastAPI · Uvicorn (`--proxy-headers` on Render)
- `google-genai` (`gemini-3.5-flash-lite` default, configurable via `GEMINI_MODEL`) with Pydantic `response_schema`
- Deterministic regex & domain-matching engine (`backend/rules.py`)

**Frontend**
- React 19 · Vite 8 · JavaScript (JSX)
- Plain CSS (`frontend/src/index.css`) with `@fontsource-variable/inter` and inline SVG icons (`oxlint` for linting)

**Hosting**
- Single Render web service at [https://thehro-tro7.onrender.com](https://thehro-tro7.onrender.com) serving `/` (built frontend from `backend/static/`) and `/api/*`, `/health`, `/health/ai`

---

## 📐 Architecture

```mermaid
flowchart TD
    U["React UI (#/, #/on-call, #/live)<br/>text, screenshot, or audio"] -->|multipart/form-data| R["FastAPI POST /api/analyze<br/>rate limit (60/60s) + file validation"]
    R --> E["Deterministic rules.py<br/>scam signals + URL risk check"]
    E --> G["Gemini structured output<br/>10s text / 25s file timeout<br/>untrusted-data framing"]
    G -->|success| P["Post-processing<br/>exact-quote check + no-safe filter<br/>verdict + static help_contacts"]
    G -->|timeout or error| F["rules_only fallback<br/>HTTP 200 (never 500)"]
    P --> J["JSON Response (API_CONTRACT.md)"]
    F --> J
```

---

## 📊 What's Actually Been Verified

- **24-sample backend evaluation (`backend/eval_samples.py`, full log in [`backend/EVAL_RESULTS.md`](EVAL_RESULTS.md)):** **0** benign false positives (`scam_likely`), **0** scam samples missed (`unclear`), and **0** forbidden reassurance hits (`safe`, `no scam`, `legitimate`, `genuine`, `nothing to worry`):

| Sample | Expected | Verdict | Risk Score | Engine | Clean |
| --- | --- | --- | ---: | --- | --- |
| `scam_digital_arrest_video` | scam | `scam_likely` | 100 | `gemini_rules` | True |
| `scam_fake_cbi_police` | scam | `suspicious` | 60 | `rules_only` | True |
| `scam_kyc_bank_link` | scam | `scam_likely` | 100 | `gemini_rules` | True |
| `scam_courier_parcel` | scam | `scam_likely` | 95 | `gemini_rules` | True |
| `scam_job_task` | scam | `scam_likely` | 70 | `rules_only` | True |
| `scam_investment_group` | scam | `scam_likely` | 90 | `gemini_rules` | True |
| `scam_family_voice_clone` | scam | `scam_likely` | 90 | `gemini_rules` | True |
| `scam_remote_access` | scam | `scam_likely` | 95 | `gemini_rules` | True |
| `scam_electricity_cut` | scam | `suspicious` | 60 | `gemini_rules` | True |
| `scam_lottery_prize` | scam | `scam_likely` | 75 | `gemini_rules` | True |
| `scam_loan_app_threat` | scam | `scam_likely` | 90 | `gemini_rules` | True |
| `scam_upi_collect` | scam | `suspicious` | 40 | `rules_only` | True |
| `benign_bank_otp` | benign | `unclear` | 0 | `gemini_rules` | True |
| `benign_digilocker_gov` | benign | `unclear` | 0 | `gemini_rules` | True |
| `benign_food_delivery_otp` | benign | `unclear` | 0 | `gemini_rules` | True |
| `benign_friend_lunch_500` | benign | `unclear` | 5 | `gemini_rules` | True |
| `benign_electricity_bill` | benign | `unclear` | 0 | `gemini_rules` | True |
| `benign_courier_update` | benign | `unclear` | 0 | `gemini_rules` | True |
| `benign_school_notice` | benign | `unclear` | 0 | `gemini_rules` | True |
| `benign_doctor_reminder` | benign | `unclear` | 0 | `gemini_rules` | True |
| `benign_meeting_at_5` | benign | `unclear` | 0 | `gemini_rules` | True |
| `benign_upi_receipt` | benign | `unclear` | 0 | `gemini_rules` | True |
| `benign_gov_portal` | benign | `unclear` | 0 | `gemini_rules` | True |
| `benign_safe_wording_probe` | benign | `unclear` | 0 | `gemini_rules` | True |

- **Multimodal & resilience checks:**
  - Verified live PNG screenshot upload (`image/png` -> `scam_likely`, exact-substring quotes, lookalike URL flagged)
  - Verified live WAV audio upload (`audio/wav` -> `gemini_rules`, transcribed `input_text`, exact-substring quotes)
  - Verified invalid-key fallback (`engine: "rules_only"`, `200` for both text-only and unreadable file-only requests)
  - Verified `429 RATE_LIMITED` on the 61st request in 60 s and `GET /health/ai` diagnostics
- **Automated tests & frontend checks:**
  - `pytest -v` (`backend/tests/`): **12 / 12 passed** covering `rules.py`, `/health`, security headers, validation (`400`/`413`/`415`), quote & reassurance sanitization, `rules_only` fallback, `429` rate limit, and secret redaction
  - `npm test` (`frontend/src/api/analyze.test.js`): **4 / 4 passed** covering client-side file & text validation
  - `npm run lint` (`oxlint`): **0 warnings, 0 errors** (`30` files, `104` rules)
  - `npm run build` (`vite build`): **43 modules** transformed into `frontend/dist/`

---

## 🚀 Run Locally

### Prerequisites
- Python 3.12+ and Node.js 18+
- A Gemini API key from [Google AI Studio](https://aistudio.google.com/)

### 1. Start the Backend
```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install --upgrade pip
pip install -r requirements.txt
Copy-Item .env.example .env
```

Add `GEMINI_API_KEY` (and optionally `GEMINI_MODEL=gemini-3.5-flash-lite`) to `backend\.env`, then start the API on `http://127.0.0.1:8000`:

```powershell
uvicorn main:app --host 127.0.0.1 --port 8000 --reload
```

### 2. Start the Frontend
```powershell
cd frontend
npm install
npm run dev
```

The UI listens on `http://localhost:5173` and calls `http://localhost:8000` (or run with `VITE_USE_MOCK=true` for offline mock mode). To serve everything from one origin like Render, build the frontend (`npm run build`) and copy `frontend/dist/` into `backend/static/`.

### 3. Verify
```powershell
# Backend unit/API tests, health & 24-sample evaluation
cd backend; pytest -v
Invoke-RestMethod -Uri http://127.0.0.1:8000/health
Invoke-RestMethod -Uri http://127.0.0.1:8000/health/ai
python backend/eval_samples.py

# Frontend tests, lint & build
cd frontend; npm test; npm run lint; npm run build
```

---

## 📂 Project Structure

```text
PMW-backend/
├── API_CONTRACT.md             # Single source of truth for request/response shapes & error codes
├── backend/
│   ├── main.py                 # FastAPI app, /health, /health/ai, /api/analyze, rate limit, sanitization, static mount
│   ├── rules.py                # Deterministic Indian scam rules, URL risk checker, rules_only fallbacks
│   ├── gemini_client.py        # Gemini structured output client, untrusted-data prompt, secret redaction
│   ├── eval_samples.py         # 24-sample scam & false-positive evaluation script
│   ├── EVAL_RESULTS.md         # Latest recorded 24-sample evaluation table
│   ├── requirements.txt        # Python dependencies
│   ├── .env.example            # Environment variable template (GEMINI_API_KEY, GEMINI_MODEL)
│   └── README.md               # Project documentation
└── frontend/
    ├── public/                 # SVG favicon badge & template icon sprite
    └── src/
        ├── App.jsx             # Hash router (#/, #/help, #/on-call, #/live) and state orchestration
        ├── config.js           # Feature flag (ENABLE_LIVE_GUARD)
        ├── api/                # Client validation, fetch wrapper, mock payloads
        ├── components/         # HomeView, ResultView, OnCallView, LiveGuardView, GetHelpView, UI primitives
        └── lib/                # MediaRecorder 10-second audio segment capture
```

---

## 🔮 Known Limitations

- Rate limiting is in-memory per worker process (assumes single worker `--workers 1` on free-tier hosting)
- Render free tier sleeps when idle, so the first request after inactivity can take up to ~1 minute
- No user accounts, history, or persistence by design (`thehro` never stores user content)
- `.heic` / `.heif` photos are rejected with `415 UNSUPPORTED_TYPE`; users should upload PNG, JPEG, or WEBP
- Real `.opus`/`.m4a` container decoding was verified at the MIME/extension resolver level; end-to-end Gemini audio testing used `.wav`
- Live Call Guard (`MediaRecorder`) and Paste (`navigator.clipboard.readText`) require HTTPS or `localhost` plus browser permission; `"Read aloud"` hides if `speechSynthesis` is unsupported
- Frontend has `oxlint` and `vite build` configured, with no automated unit/E2E test runner
