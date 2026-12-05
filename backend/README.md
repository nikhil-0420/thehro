# 🛑 thehro

### The Scam "Pause Button" for Scared, Non-Technical Users — Hybrid Deterministic Rules + Multimodal Gemini, Grounded in Exact Quotes

[![Live App](https://img.shields.io/badge/Live-Render-46E3B7?style=for-the-badge&logo=render&logoColor=white)](https://thehro-tro7.onrender.com)
[![API Health](https://img.shields.io/badge/API-Health-009688?style=for-the-badge&logo=fastapi&logoColor=white)](https://thehro-tro7.onrender.com/health)
[![AI Health](https://img.shields.io/badge/AI-Health-4285F4?style=for-the-badge&logo=google-gemini&logoColor=white)](https://thehro-tro7.onrender.com/health/ai)
[![Python](https://img.shields.io/badge/Python-3.12+-3776AB?style=for-the-badge&logo=python&logoColor=white)](https://www.python.org/)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.115-009688?style=for-the-badge&logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com/)

[**Live App**](https://thehro-tro7.onrender.com) · [**API Health**](https://thehro-tro7.onrender.com/health) · [**AI Health**](https://thehro-tro7.onrender.com/health/ai) · [**API Docs**](https://thehro-tro7.onrender.com/docs)

> ⚠️ **Honest framing, up front:** `thehro` ("hold on") is a hackathon prototype built as an emergency pause button for scam pressure. It never declares a message "safe" — low-risk inputs return `unclear` with verification steps. It does not store user data, intercept live calls, or replace official reporting channels (`1930` and `cybercrime.gov.in`).

---

## 📌 Overview

Scams work by removing your pause: urgency, fake authority, fear, secrecy, and "stay on the video call." When someone is panicked, they do not need a technical security report — they need calm, plain-English clarity in seconds.

**thehro** accepts a pasted message, a screenshot, or a voice note / call recording (`message` or `on_call` context) and returns:

- A plain-English **verdict** (`scam_likely`, `suspicious`, or `unclear` — never `"safe"`) and `0–100` risk score
- The **pressure tactics** being used (`authority`, `fear`, `isolation`, `secrecy`, `urgency`, `payment_demand`, `too_good_to_be_true`)
- **Exact-substring evidence quotes** verified against `input_text` so the UI can highlight suspicious phrases
- **Link risk checks** flagging lookalike bank/agency domains, suspicious TLDs, raw IPs, and URL shorteners
- **What to do right now** (always starting with hanging up when `context=on_call`), **what not to do**, **one calm sentence to say to the caller**, and a **WhatsApp-ready message** to alert a trusted contact
- **Static official help contacts** (`1930` National Cyber Crime Helpline and `https://cybercrime.gov.in`), written by backend code — never invented by the AI

---

## ✨ Features

| Feature | Description |
| --- | --- |
| ⚡ **Hybrid engine (`gemini_rules` + `rules_only`)** | Deterministic Indian scam rules (`rules.py`) run first and feed hints to Gemini (`gemini-3.5-flash-lite`) with structured JSON output. If Gemini fails or times out (`10s` text / `25s` file), the API returns `200` with `rules_only` |
| 🇮🇳 **Indian scam & language coverage** | Detects digital arrest (CBI/ED/police/TRAI), KYC/bank/OTP/UPI/AnyDesk scams, seized courier parcels, task-job/investment traps, family voice-clone emergencies, electricity cut threats, lottery fees, and loan-app extortion. Understands English, Hindi, and other Indian languages (including Hindi in Latin script) and always responds in simple English |
| 🖼️🎙️ **Multimodal uploads** | Accepts screenshots (`png`, `jpg`/`jpeg`, `webp`) and voice notes / call recordings (`mp3`, `wav`, `m4a`, `mp4`, `aac`, `ogg`, `oga`, `opus`, `webm`) up to `8 MB` via Gemini inline data |
| 🔍 **Verified evidence & no-"safe" guardrails** | Drops any model quote that is not an exact substring of `input_text`. Strips reassuring words (`safe`, `no scam`, `legitimate`, `genuine`, `nothing to worry`) across all output fields |
| 🔗 **Lookalike URL detection** | Extracts URLs from text or transcribed media and flags lookalike bank/agency domains, suspicious TLDs, shorteners, and raw IP links |
| 🔒 **Privacy-first & rate-limited** | Zero storage or logging of user content. Protected by an in-memory per-IP rate limit (`60` requests / `60s`, returning `429 RATE_LIMITED`) |

---

## 🏗️ Tech Stack

**Backend**
- Python · FastAPI · Uvicorn (`--proxy-headers` on Render)
- `google-genai` (`gemini-3.5-flash-lite` default, configurable via `GEMINI_MODEL`) with Pydantic `response_schema`
- Deterministic regex & domain-matching engine (`backend/rules.py`)

**Frontend**
- *(Built static bundle served by FastAPI from `backend/static/` — see `frontend` branch for UI stack details)*

**Hosting**
- Single Render web service at [https://thehro-tro7.onrender.com](https://thehro-tro7.onrender.com) serving `/` (frontend) and `/api/*`, `/health`, `/health/ai`

---

## 📐 Architecture

```mermaid
flowchart TD
    U["User input<br/>text, screenshot, or audio<br/>context: message | on_call"] --> R["FastAPI POST /api/analyze<br/>rate limit (60/60s) + file validation"]
    R --> E["Deterministic rules.py<br/>scam signals + URL risk check"]
    E --> G["Gemini structured output<br/>10s text / 25s file timeout<br/>untrusted-data framing"]
    G -->|success| P["Post-processing<br/>exact-quote check + no-safe filter<br/>verdict + static help_contacts"]
    G -->|timeout or error| F["rules_only fallback<br/>HTTP 200 (never 500)"]
    P --> J["JSON Response (API_CONTRACT.md)"]
    F --> J
```

---

## 📊 What's Actually Been Verified

- **24-sample evaluation (`backend/eval_samples.py`, recorded in [`backend/EVAL_RESULTS.md`](EVAL_RESULTS.md)):**
  - **12 Indian scam samples** (digital arrest, fake CBI/police, KYC link, courier drugs, task job, investment group, family voice clone, AnyDesk/TeamViewer, electricity cut, lottery fee, loan-app blackmail, UPI collect): **0 missed** (`unclear` = `0`; all scored `suspicious` or `scam_likely`)
  - **12 benign / tricky samples** (real bank OTP with "do not share", DigiLocker notice, Swiggy delivery PIN, friend asking Rs 500 for lunch, electricity bill reminder, courier update, school notice, doctor reminder, casual chat, UPI receipt, income tax portal, safe-wording probe): **0 false positives** (`scam_likely` = `0`; all scored `unclear` with `risk_score` `0–5`)
  - **Forbidden reassurance hits:** **0** across all 24 samples
- **Multimodal & resilience checks:**
  - Verified live PNG screenshot upload (`image/png` -> `scam_likely`, exact-substring quotes, lookalike URL flagged)
  - Verified live WAV audio upload (`audio/wav` -> `gemini_rules`, transcribed `input_text`, exact-substring quotes)
  - Verified invalid-key fallback (`engine: "rules_only"`, `200` for both text-only and unreadable file-only requests)
  - Verified `429 RATE_LIMITED` on the 61st request in 60 s and `GET /health/ai` diagnostics

---

## 🚀 Run Locally

### Prerequisites
- Python 3.12+
- A Gemini API key from [Google AI Studio](https://aistudio.google.com/)

### Setup & Start (Windows PowerShell)
```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install --upgrade pip
pip install -r requirements.txt
Copy-Item .env.example .env
```

Add `GEMINI_API_KEY` (and optionally `GEMINI_MODEL=gemini-3.5-flash-lite`) to `backend\.env`, then start the API:

```powershell
uvicorn main:app --host 127.0.0.1 --port 8000 --reload
```

Verify health and run the evaluation suite:

```powershell
Invoke-RestMethod -Uri http://127.0.0.1:8000/health
Invoke-RestMethod -Uri http://127.0.0.1:8000/health/ai
python eval_samples.py
```

---

## 📂 Project Structure (Backend)

```text
PMW-backend/
├── API_CONTRACT.md         # Single source of truth for request/response shapes & error codes
└── backend/
    ├── main.py             # FastAPI app, /health, /health/ai, /api/analyze, rate limit, sanitization, static mount
    ├── rules.py            # Deterministic Indian scam rules, URL risk checker, rules_only fallbacks
    ├── gemini_client.py    # Gemini structured output client, untrusted-data prompt, secret redaction
    ├── eval_samples.py     # 24-sample scam & false-positive evaluation script
    ├── EVAL_RESULTS.md     # Latest recorded 24-sample evaluation table
    ├── requirements.txt    # Python dependencies
    ├── .env.example        # Environment variable template (GEMINI_API_KEY, GEMINI_MODEL)
    └── README.md           # Project documentation
```

---

## 🔮 Known Limitations

- Rate limiting is in-memory per worker process (assumes single worker `--workers 1` on free-tier hosting)
- Render free tier sleeps when idle, so the first request after inactivity can take up to ~1 minute
- No user accounts, history, or persistence by design (`thehro` never stores user content)
- `.heic` / `.heif` photos are rejected with `415 UNSUPPORTED_TYPE`; users should upload PNG, JPEG, or WEBP
- Real `.opus`/`.m4a` container decoding was verified at the MIME/extension resolver level; end-to-end Gemini audio testing used `.wav`
