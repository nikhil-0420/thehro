# Backend Skills

Selected from `installed_skills_sorted.md` (20 skills total) for the FastAPI + Gemini API backend (Fraud Shield).
Skills are loaded on demand when their trigger is relevant, except the two mandatory skills which apply to all backend work.

## Mandatory (Apply to All Backend Work)

- `gravitas` — Engineering rigor, verification, and clean execution across all backend tasks.
- `ponytail` — Structured, reliable delivery across all backend work.

## API & Backend Core

- `fastapi-pro` **[Load by default]** — Load when building FastAPI routes, async handlers, middleware, and dependency injection.
- `pydantic-models-py` **[Load by default]** — Load when defining request/response schemas to match `API_CONTRACT.md` exactly.
- `async-python-patterns` **[Load by default]** — Load when writing async FastAPI endpoints, concurrent Gemini calls, or `asyncio` I/O.
- `file-uploads` **[Load if needed]** — Load when the problem requires handling uploaded audio, image, screenshot, or document files.

## Gemini & LLM Integration

- `gemini-api-dev` **[Load by default]** — Load when calling Gemini models via `google-genai` (text, audio, image, or multimodal inputs).
- `llm-structured-output` **[Load by default]** — Load when enforcing strict JSON/schema-validated outputs from Gemini for API responses.
- `llm-caching` **[Load if needed]** — Load when caching repeated Gemini analysis results to reduce latency and API cost.

## Multimodal & Fraud / Scam Detection

- `audio-transcriber` **[Load if needed]** — Load when the problem involves scam call recordings, voice notes, or audio transcription.
- `verify-document` **[Load if needed]** — Load when checking uploaded PDFs or images/screenshots for tampering or forgery.
- `email-security` **[Load if needed]** — Load when analyzing phishing emails, SPF/DKIM/DMARC headers, or BEC scam patterns.
- `threat-intelligence` **[Load if needed]** — Load when enriching IOCs, scam campaigns, impersonation, or threat-actor signals.

## Security, Resilience & Rate Limiting

- `backend-security-coder` **[Load by default]** — Load when validating/sanitizing inputs, handling `.env` / `GEMINI_API_KEY`, and hardening endpoints.
- `prompt-injection-defense` **[Load by default]** — Load when passing untrusted user/scam text or payloads into Gemini prompts.
- `error-handling-patterns` **[Load by default]** — Load when implementing timeouts, upstream Gemini error handling, and clean HTTP error responses.
- `api-rate-limit-handler` **[Load if needed]** — Load when adding endpoint rate limiting or bounded backoff/retry handling for 429 and transient 5xx errors.

## Observability, Debugging & Testing

- `observability-and-instrumentation` **[Load by default]** — Load when adding structured logging, latency/error metrics, and request diagnostics.
- `diagnosing-bugs` **[Load if needed]** — Load when an endpoint, Gemini call, or async pipeline fails and needs fast root-cause diagnosis.
- `pytest-skill` **[Load by default — limited]** — Load when writing a single smoke test of the main endpoint (keep limited to one smoke test).
