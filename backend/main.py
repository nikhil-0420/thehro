import asyncio
import uuid
from pathlib import Path
from typing import Any

from fastapi import FastAPI, File, Form, Request, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from fastapi.staticfiles import StaticFiles

from gemini_client import analyze_with_gemini
from rules import (
    analyze_with_rules,
    build_rules_only_payload,
    compute_verdict,
    extract_links,
)

app = FastAPI(title="thehro API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

MAX_TEXT_LENGTH = 5000
GEMINI_TIMEOUT_SECONDS = 10.0
VALID_CONTEXTS = {"message", "on_call"}

STATIC_HELP_CONTACTS = [
    {
        "name": "National Cyber Crime Helpline",
        "type": "call",
        "value": "1930",
        "note": "Free. Report fraud as early as possible.",
    },
    {
        "name": "Report online",
        "type": "link",
        "value": "https://cybercrime.gov.in",
        "note": "Official cyber crime portal.",
    },
    {
        "name": "Your bank",
        "type": "text",
        "value": "Use the number on the back of your card",
        "note": "Ask them to block your card or freeze transfers.",
    },
]


class APIError(Exception):
    def __init__(self, status_code: int, code: str, message: str) -> None:
        self.status_code = status_code
        self.code = code
        self.message = message


@app.exception_handler(APIError)
async def api_error_handler(_request: Request, exc: APIError) -> JSONResponse:
    return JSONResponse(
        status_code=exc.status_code,
        content={"error": {"code": exc.code, "message": exc.message}},
    )


@app.exception_handler(Exception)
async def unhandled_error_handler(_request: Request, _exc: Exception) -> JSONResponse:
    return JSONResponse(
        status_code=500,
        content={"error": {"code": "INTERNAL", "message": "Something went wrong. Please try again."}},
    )


@app.get("/health")
def health() -> dict[str, str]:
    """Health check endpoint."""
    return {"status": "ok"}


@app.post("/api/analyze")
async def analyze(
    text: str | None = Form(default=None),
    file: UploadFile | None = File(default=None),
    context: str = Form(default="message"),
) -> dict[str, Any]:
    """Analyze a suspicious message, screenshot, or audio recording."""
    if context not in VALID_CONTEXTS:
        raise APIError(400, "BAD_REQUEST", "context must be 'message' or 'on_call'.")

    cleaned_text = text.strip() if text else ""
    if not cleaned_text and file is None:
        raise APIError(400, "BAD_REQUEST", "Please provide either text or a file to analyze.")

    if len(cleaned_text) > MAX_TEXT_LENGTH:
        raise APIError(400, "BAD_REQUEST", f"Text must be {MAX_TEXT_LENGTH} characters or fewer.")

    result_id = f"an_{uuid.uuid4().hex[:8]}"
    input_source = "text" if cleaned_text else "image"
    rules_hints = analyze_with_rules(cleaned_text) if cleaned_text else None

    try:
        gem_out = await asyncio.wait_for(
            asyncio.to_thread(
                analyze_with_gemini,
                text=cleaned_text,
                context=context,
                rules_hints=rules_hints,
            ),
            timeout=GEMINI_TIMEOUT_SECONDS,
        )
    except Exception:
        return build_rules_only_payload(
            result_id=result_id,
            input_text=cleaned_text,
            input_source=input_source,
            context=context,
            help_contacts=STATIC_HELP_CONTACTS,
        )

    final_input_text = cleaned_text or (gem_out.get("input_text") or "").strip()
    risk_score = max(0, min(100, int(gem_out["risk_score"])))
    verdict = compute_verdict(risk_score)

    # Keep only evidence quotes that are exact substrings of input_text.
    verified_evidence = [
        {"quote": item["quote"], "reason": item["reason"]}
        for item in gem_out.get("evidence", [])
        if item.get("quote") and item["quote"] in final_input_text
    ][:5]

    what_to_do_now = list(gem_out.get("what_to_do_now", []))
    if context == "on_call":
        first = what_to_do_now[0].lower() if what_to_do_now else ""
        if not any(kw in first for kw in ("hang up", "end the call", "disconnect", "cut the call")):
            what_to_do_now.insert(0, "Hang up or end the call right now.")

    return {
        "id": result_id,
        "verdict": verdict,
        "risk_score": risk_score,
        "confidence": gem_out["confidence"],
        "headline": gem_out["headline"][:80],
        "summary": gem_out["summary"],
        "scam_type": gem_out["scam_type"],
        "tactics": gem_out.get("tactics", [])[:5],
        "evidence": verified_evidence,
        "input_source": input_source,
        "input_text": final_input_text,
        "links": extract_links(final_input_text),
        "what_to_do_now": what_to_do_now[:5],
        "do_not": list(gem_out.get("do_not", []))[:3],
        "say_this": gem_out.get("say_this"),
        "trusted_contact_message": gem_out["trusted_contact_message"][:300],
        "help_contacts": STATIC_HELP_CONTACTS,
        "engine": "gemini_rules",
    }


_STATIC_DIR = Path(__file__).parent / "static"
if _STATIC_DIR.exists():
    app.mount("/", StaticFiles(directory=_STATIC_DIR, html=True), name="static")
