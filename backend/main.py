import uuid
from typing import Any

from fastapi import FastAPI, File, Form, Request, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

app = FastAPI(title="thehro API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

MAX_TEXT_LENGTH = 5000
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

    # Step 1 scaffold: return contract example payload so frontend can integrate immediately.
    return {
        "id": f"an_{uuid.uuid4().hex[:8]}",
        "verdict": "scam_likely",
        "risk_score": 94,
        "confidence": "high",
        "headline": "This is almost certainly a scam.",
        "summary": "No real police or CBI officer arrests people over a video call or asks for money to close a case.",
        "scam_type": "digital_arrest",
        "tactics": [
            {"tactic": "authority", "explanation": "Pretends to be CBI officers."},
            {"tactic": "fear", "explanation": "Threatens arrest and a frozen bank account."},
            {"tactic": "isolation", "explanation": "Tells you to stay on the video call."},
            {"tactic": "secrecy", "explanation": "Tells you not to tell your family."},
        ],
        "evidence": [
            {"quote": "you are under digital arrest", "reason": "Digital arrest does not exist in Indian law."},
            {"quote": "do not tell anyone", "reason": "Scammers isolate you so no one can stop you."},
        ],
        "input_source": "text" if cleaned_text else "image",
        "input_text": cleaned_text
        or "This is CBI. A parcel in your name has drugs. You are under digital arrest, stay on video and do not tell anyone.",
        "links": [
            {
                "url": "http://sbi-kyc-update.xyz/login",
                "risk": "high",
                "reason": "Not an official bank website address.",
            }
        ],
        "what_to_do_now": [
            "Hang up or end the video call now.",
            "Do not send any money or share any OTP.",
            "Call someone you trust and tell them what happened.",
            "Call 1930 to report it.",
        ],
        "do_not": [
            "Do not stay on the call.",
            "Do not move money to a 'safe account'.",
            "Do not click any link they sent.",
        ],
        "say_this": "I will call back on the official number.",
        "trusted_contact_message": (
            "I think someone is trying to scam me right now, pretending to be CBI. "
            "Please call me immediately. I am not sending any money."
        ),
        "help_contacts": STATIC_HELP_CONTACTS,
        "engine": "gemini_rules",
    }
