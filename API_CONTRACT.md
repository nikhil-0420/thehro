# API_CONTRACT.md

Single source of truth for the backend and frontend agents.
**Neither agent edits this file.** If a change is needed, tell the human owner, who edits it in `main` and merges `main` into both branches.

> STATUS: TEMPLATE. The owner fills this in at kickoff (after the problem statement is revealed) and commits it to `main` before either agent starts.

---

## 1. Problem summary

<!-- 2-3 lines: what the product does, who the user is, what the demo shows. -->

## 2. Conventions

- Base URL: `http://localhost:8000`
- Frontend dev origin (CORS allowed): `http://localhost:5173`
- All requests and responses are JSON (`Content-Type: application/json`), unless an endpoint says `multipart/form-data`.
- Field names are `snake_case`. Timestamps are ISO 8601 UTC strings.
- Success: HTTP 200 with the response body below.
- Error: HTTP 4xx/5xx with this body, always:

```json
{ "error": { "code": "BAD_REQUEST", "message": "Human-readable message" } }
```

Error codes: `BAD_REQUEST` (400), `NOT_FOUND` (404), `UPSTREAM_FAILED` (502, the Gemini call failed), `INTERNAL` (500).

---

## 3. Endpoints

### GET /health

Response:

```json
{ "status": "ok" }
```

---

### POST /api/<endpoint-name>   <!-- REPLACE: the main endpoint, e.g. /api/analyze -->

Purpose: <!-- one line -->

Request:

```json
{
  "input_type": "text",
  "content": "example input from the user"
}
```

| Field | Type | Required | Notes |
|---|---|---|---|
| input_type | string | yes | one of: `text`, ... |
| content | string | yes | max N characters |

Response:

```json
{
  "id": "res_001",
  "verdict": "high_risk",
  "risk_score": 87,
  "reasons": [
    "Reason one in plain language",
    "Reason two in plain language"
  ],
  "recommended_action": "Do not share OTP. Hang up and call the official number."
}
```

| Field | Type | Notes |
|---|---|---|
| id | string | unique per result |
| verdict | string | one of: `safe`, `suspicious`, `high_risk` |
| risk_score | integer | 0-100 |
| reasons | string[] | 1-5 items, shown in the UI as a list |
| recommended_action | string | one short sentence |

---

### <!-- ADD MORE ENDPOINTS BELOW. Same format: purpose, request, request table, response, response table. -->

---

## 4. Mock data for the frontend

The frontend mock layer returns the example response payloads above, unchanged. If an endpoint has several outcomes, list one example per outcome here so the UI can be tested against each:

```json
// verdict: safe
// verdict: suspicious
// verdict: high_risk
```

## 5. Out of scope

<!-- Anything explicitly NOT being built, so agents do not add it. -->