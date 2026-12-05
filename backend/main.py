import asyncio
import logging
import re
import time
import uuid
from collections import defaultdict, deque
from pathlib import Path
from typing import Any

from fastapi import FastAPI, File, Form, Request, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.middleware.gzip import GZipMiddleware
from fastapi.responses import JSONResponse
from fastapi.staticfiles import StaticFiles

from gemini_client import analyze_with_gemini, check_gemini_health, redact_secrets
from rules import (
    analyze_with_rules,
    build_rules_only_payload,
    build_unreadable_file_payload,
    compute_verdict,
    extract_links,
)

logger = logging.getLogger("thehro")

app = FastAPI(title="thehro API")

app.add_middleware(GZipMiddleware, minimum_size=500)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["*"],
)


@app.middleware("http")
async def add_security_headers(request: Request, call_next: Any) -> Any:
    """Attach baseline defensive security and static asset cache headers."""
    response = await call_next(request)
    response.headers.setdefault("X-Content-Type-Options", "nosniff")
    response.headers.setdefault("X-Frame-Options", "DENY")
    response.headers.setdefault("Referrer-Policy", "no-referrer")
    response.headers.setdefault("Permissions-Policy", "camera=(), geolocation=()")
    if request.url.path.startswith("/assets/"):
        response.headers.setdefault("Cache-Control", "public, max-age=31536000, immutable")
    return response

MAX_TEXT_LENGTH = 5000
MAX_FILE_BYTES = 8 * 1024 * 1024  # 8 MB
GEMINI_TEXT_TIMEOUT_SECONDS = 10.0
GEMINI_FILE_TIMEOUT_SECONDS = 25.0
VALID_CONTEXTS = {"message", "on_call"}

RATE_LIMIT_MAX_REQUESTS = 60
RATE_LIMIT_WINDOW_SECONDS = 60.0
_rate_buckets: dict[str, deque[float]] = defaultdict(deque)

IMAGE_MIME_BY_EXT = {
    ".png": "image/png",
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".webp": "image/webp",
}
IMAGE_MIME_ALIASES = {
    "image/png": "image/png",
    "image/jpeg": "image/jpeg",
    "image/jpg": "image/jpeg",
    "image/webp": "image/webp",
}
AUDIO_MIME_BY_EXT = {
    ".mp3": "audio/mpeg",
    ".wav": "audio/wav",
    ".m4a": "audio/mp4",
    ".mp4": "audio/mp4",
    ".aac": "audio/aac",
    ".webm": "audio/webm",
    ".ogg": "audio/ogg",
    ".oga": "audio/ogg",
    ".opus": "audio/ogg",
}
AUDIO_MIME_ALIASES = {
    "audio/mpeg": "audio/mpeg",
    "audio/mp3": "audio/mpeg",
    "audio/wav": "audio/wav",
    "audio/x-wav": "audio/wav",
    "audio/mp4": "audio/mp4",
    "audio/x-m4a": "audio/mp4",
    "audio/m4a": "audio/mp4",
    "audio/mp4a-latm": "audio/mp4",
    "video/mp4": "audio/mp4",
    "audio/aac": "audio/aac",
    "audio/x-aac": "audio/aac",
    "audio/webm": "audio/webm",
    "video/webm": "audio/webm",  # MediaRecorder audio-only blobs often carry video/webm
    "audio/ogg": "audio/ogg",
    "audio/opus": "audio/ogg",
}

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


_FORBIDDEN_REASSURANCE_RE = re.compile(
    r"\b(?:safe|no\s+scam|legitimate|genuine|nothing\s+to\s+worry)\b",
    re.IGNORECASE,
)

_UNCLEAR_HEADLINE = "No clear signs of a scam, but stay careful."
_UNCLEAR_SUMMARY = "No clear scam signs were found, but always verify through an official app or number."
_UNCLEAR_TRUSTED_MSG = "I received a message and want to double-check it with you before I take any action."
_UNCLEAR_ON_CALL_TRUSTED_MSG = "I am on a call and want to double-check it with you before I take any action."
_FALLBACK_WHAT_TO_DO = [
    "Verify through the official app or number.",
    "Do not send money, share OTPs, or install any app.",
    "Call someone you trust to double-check.",
]
_FALLBACK_DO_NOT = [
    "Do not send money or share OTPs.",
    "Do not click any link until you verify.",
]


def _has_forbidden_reassurance(value: str) -> bool:
    cleaned = re.sub(r"\bsafe\s+account\b", "", value, flags=re.IGNORECASE)
    return bool(_FORBIDDEN_REASSURANCE_RE.search(cleaned))


def sanitize_output_fields(
    result: dict[str, Any],
    links: list[dict[str, str]],
    context: str = "message",
) -> dict[str, Any]:
    """Enforce unclear overrides and strip forbidden reassurance wording across all verdicts."""
    verdict = result["verdict"]
    risk_score = result["risk_score"]
    unclear_trusted_msg = (
        _UNCLEAR_ON_CALL_TRUSTED_MSG if context == "on_call" else _UNCLEAR_TRUSTED_MSG
    )

    if verdict == "unclear":
        result["headline"] = _UNCLEAR_HEADLINE
        result["confidence"] = "medium" if (risk_score == 0 and not links) else "low"
        result["trusted_contact_message"] = unclear_trusted_msg
        result["do_not"] = [item for item in result.get("do_not", []) if "worry" not in item.lower()]

    if _has_forbidden_reassurance(result.get("headline", "")):
        if verdict == "scam_likely":
            result["headline"] = "This is almost certainly a scam."
        elif verdict == "suspicious":
            result["headline"] = "This looks suspicious. Pause before you act."
        else:
            result["headline"] = _UNCLEAR_HEADLINE

    if _has_forbidden_reassurance(result.get("summary", "")):
        result["summary"] = _UNCLEAR_SUMMARY

    if _has_forbidden_reassurance(result.get("trusted_contact_message", "")):
        result["trusted_contact_message"] = unclear_trusted_msg

    what_to_do = [
        item for item in result.get("what_to_do_now", []) if not _has_forbidden_reassurance(item)
    ]
    for step in _FALLBACK_WHAT_TO_DO:
        if len(what_to_do) >= 3:
            break
        if step not in what_to_do:
            what_to_do.append(step)
    result["what_to_do_now"] = what_to_do[:5]

    do_not = [item for item in result.get("do_not", []) if not _has_forbidden_reassurance(item)]
    for item in _FALLBACK_DO_NOT:
        if len(do_not) >= 2:
            break
        if item not in do_not:
            do_not.append(item)
    result["do_not"] = do_not[:3]

    if result.get("say_this") and _has_forbidden_reassurance(result["say_this"]):
        result["say_this"] = "I will verify this through the official number."

    return result


def _check_rate_limit(request: Request) -> None:
    client_ip = request.client.host if request.client else "unknown"
    now = time.monotonic()
    cutoff = now - RATE_LIMIT_WINDOW_SECONDS

    if len(_rate_buckets) > 1024:
        stale_ips = [ip for ip, b in _rate_buckets.items() if not b or b[-1] < cutoff]
        for ip in stale_ips:
            del _rate_buckets[ip]

    bucket = _rate_buckets[client_ip]
    while bucket and bucket[0] < cutoff:
        bucket.popleft()
    if len(bucket) >= RATE_LIMIT_MAX_REQUESTS:
        raise APIError(429, "RATE_LIMITED", "Too many requests. Please wait a minute and try again.")
    bucket.append(now)


def _resolve_media(upload: UploadFile) -> tuple[str, str]:
    """Return (input_source, normalized_mime_type) or raise APIError(415)."""
    content_type = (upload.content_type or "").split(";")[0].strip().lower()
    ext = Path(upload.filename or "").suffix.lower()

    if ext in {".heic", ".heif"} or content_type in {"image/heic", "image/heif"}:
        raise APIError(
            415,
            "UNSUPPORTED_TYPE",
            "HEIC/HEIF photos are not supported. Please upload a PNG, JPEG, or WEBP screenshot.",
        )

    if content_type in {"", "application/octet-stream"}:
        if ext in IMAGE_MIME_BY_EXT:
            return "image", IMAGE_MIME_BY_EXT[ext]
        if ext in AUDIO_MIME_BY_EXT:
            return "audio", AUDIO_MIME_BY_EXT[ext]
    else:
        if content_type in IMAGE_MIME_ALIASES:
            return "image", IMAGE_MIME_ALIASES[content_type]
        if ext in IMAGE_MIME_BY_EXT:
            return "image", IMAGE_MIME_BY_EXT[ext]
        if content_type in AUDIO_MIME_ALIASES:
            return "audio", AUDIO_MIME_ALIASES[content_type]
        if ext in AUDIO_MIME_BY_EXT:
            return "audio", AUDIO_MIME_BY_EXT[ext]

    raise APIError(
        415,
        "UNSUPPORTED_TYPE",
        "Unsupported file type. Upload PNG, JPEG, or WEBP images, or MP3, WAV, M4A, MP4, AAC, OGG, OPUS, WEBM audio.",
    )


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


@app.get("/health/ai")
async def health_ai(request: Request) -> dict[str, str]:
    """Verify Gemini connectivity and credentials without exposing secrets."""
    _check_rate_limit(request)
    try:
        await asyncio.wait_for(
            asyncio.to_thread(check_gemini_health, GEMINI_TEXT_TIMEOUT_SECONDS),
            timeout=GEMINI_TEXT_TIMEOUT_SECONDS,
        )
        return {"gemini": "ok"}
    except Exception as exc:
        reason = f"{type(exc).__name__}: {redact_secrets(str(exc))}"
        logger.warning("Gemini health check failed: %s", reason)
        return {"gemini": "error", "reason": reason}


async def _read_and_validate_upload(
    file: UploadFile | None,
    cleaned_text: str,
) -> tuple[str, bytes | None, str | None]:
    """Validate uploaded media type and size, returning (input_source, file_bytes, mime_type)."""
    if file is None:
        return "text", None, None

    input_source, mime_type = _resolve_media(file)
    file_bytes = await file.read(MAX_FILE_BYTES + 1)
    if len(file_bytes) > MAX_FILE_BYTES:
        raise APIError(413, "FILE_TOO_LARGE", "File must be 8 MB or smaller.")
    if len(file_bytes) == 0 and not cleaned_text:
        raise APIError(400, "BAD_REQUEST", "Uploaded file is empty.")
    if len(file_bytes) == 0:
        return "text", None, None
    return input_source, file_bytes, mime_type


def _build_gemini_response(
    *,
    result_id: str,
    gem_out: dict[str, Any],
    cleaned_text: str,
    input_source: str,
    context: str,
) -> dict[str, Any]:
    """Assemble and sanitize a Gemini-backed response matching API_CONTRACT.md."""
    final_input_text = cleaned_text or (gem_out.get("input_text") or "").strip()
    risk_score = max(0, min(100, int(gem_out["risk_score"])))
    verdict = compute_verdict(risk_score)
    links = extract_links(final_input_text)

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

    result = {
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
        "links": links,
        "what_to_do_now": what_to_do_now[:5],
        "do_not": list(gem_out.get("do_not", []))[:3],
        "say_this": gem_out.get("say_this"),
        "trusted_contact_message": gem_out["trusted_contact_message"][:300],
        "help_contacts": STATIC_HELP_CONTACTS,
        "engine": "gemini_rules",
    }
    return sanitize_output_fields(result, links, context=context)


def _build_fallback_response(
    *,
    result_id: str,
    cleaned_text: str,
    file_bytes: bytes | None,
    input_source: str,
    context: str,
) -> dict[str, Any]:
    """Build and sanitize a deterministic rules_only fallback response."""
    if not cleaned_text and file_bytes is not None:
        fallback = build_unreadable_file_payload(
            result_id=result_id,
            input_source=input_source,
            context=context,
            help_contacts=STATIC_HELP_CONTACTS,
        )
    else:
        fallback = build_rules_only_payload(
            result_id=result_id,
            input_text=cleaned_text,
            input_source=input_source,
            context=context,
            help_contacts=STATIC_HELP_CONTACTS,
        )
    return sanitize_output_fields(fallback, fallback["links"], context=context)


@app.post("/api/analyze")
async def analyze(
    request: Request,
    text: str | None = Form(default=None),
    file: UploadFile | None = File(default=None),
    context: str = Form(default="message"),
) -> dict[str, Any]:
    """Analyze a suspicious message, screenshot, or audio recording."""
    _check_rate_limit(request)

    if context not in VALID_CONTEXTS:
        raise APIError(400, "BAD_REQUEST", "context must be 'message' or 'on_call'.")

    cleaned_text = text.strip() if text else ""
    if not cleaned_text and file is None:
        raise APIError(400, "BAD_REQUEST", "Please provide either text or a file to analyze.")

    if len(cleaned_text) > MAX_TEXT_LENGTH:
        raise APIError(400, "BAD_REQUEST", f"Text must be {MAX_TEXT_LENGTH} characters or fewer.")

    input_source, file_bytes, mime_type = await _read_and_validate_upload(file, cleaned_text)
    result_id = f"an_{uuid.uuid4().hex[:8]}"
    rules_hints = analyze_with_rules(cleaned_text) if cleaned_text else None
    timeout_seconds = GEMINI_FILE_TIMEOUT_SECONDS if file_bytes is not None else GEMINI_TEXT_TIMEOUT_SECONDS

    try:
        gem_out = await asyncio.wait_for(
            asyncio.to_thread(
                analyze_with_gemini,
                text=cleaned_text,
                context=context,
                rules_hints=rules_hints,
                file_bytes=file_bytes,
                mime_type=mime_type,
                timeout_seconds=timeout_seconds,
            ),
            timeout=timeout_seconds,
        )
    except Exception as exc:
        logger.warning("Gemini call failed: %s: %s", type(exc).__name__, redact_secrets(str(exc)))
        return _build_fallback_response(
            result_id=result_id,
            cleaned_text=cleaned_text,
            file_bytes=file_bytes,
            input_source=input_source,
            context=context,
        )

    return _build_gemini_response(
        result_id=result_id,
        gem_out=gem_out,
        cleaned_text=cleaned_text,
        input_source=input_source,
        context=context,
    )


_STATIC_DIR = Path(__file__).parent / "static"
if _STATIC_DIR.exists():
    app.mount("/", StaticFiles(directory=_STATIC_DIR, html=True), name="static")
