from __future__ import annotations

import sys
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

import main  # noqa: E402
from gemini_client import redact_secrets  # noqa: E402

client = TestClient(main.app)


@pytest.fixture(autouse=True)
def _clear_rate_buckets() -> None:
    main._rate_buckets.clear()


def test_health_and_security_headers() -> None:
    res = client.get("/health")
    assert res.status_code == 200
    assert res.json() == {"status": "ok"}
    assert res.headers["x-content-type-options"] == "nosniff"
    assert res.headers["x-frame-options"] == "DENY"
    assert res.headers["referrer-policy"] == "no-referrer"


def test_analyze_validation_errors() -> None:
    # Missing both text and file
    res_empty = client.post("/api/analyze", data={"context": "message"})
    assert res_empty.status_code == 400
    assert res_empty.json()["error"]["code"] == "BAD_REQUEST"

    # Invalid context
    res_ctx = client.post("/api/analyze", data={"text": "hello", "context": "invalid"})
    assert res_ctx.status_code == 400
    assert res_ctx.json()["error"]["code"] == "BAD_REQUEST"

    # Over max text length
    res_long = client.post("/api/analyze", data={"text": "a" * (main.MAX_TEXT_LENGTH + 1)})
    assert res_long.status_code == 400
    assert res_long.json()["error"]["code"] == "BAD_REQUEST"

    # Unsupported file type (HEIC and .txt)
    res_heic = client.post(
        "/api/analyze",
        files={"file": ("photo.heic", b"1234", "image/heic")},
    )
    assert res_heic.status_code == 415
    assert res_heic.json()["error"]["code"] == "UNSUPPORTED_TYPE"

    # File too large (> 8 MB)
    res_big = client.post(
        "/api/analyze",
        files={"file": ("big.png", b"0" * (main.MAX_FILE_BYTES + 1), "image/png")},
    )
    assert res_big.status_code == 413
    assert res_big.json()["error"]["code"] == "FILE_TOO_LARGE"


def test_analyze_filters_hallucinated_quotes_and_forbidden_reassurance(monkeypatch: pytest.MonkeyPatch) -> None:
    sample_text = "This is CBI. Stay on the video call and do not tell anyone."

    def fake_gemini(**_kwargs):
        return {
            "risk_score": 88,
            "confidence": "high",
            "headline": "This looks completely safe and genuine.",
            "summary": "Nothing to worry about, this is legitimate.",
            "scam_type": "digital_arrest",
            "tactics": [{"tactic": "authority", "explanation": "Pretends to be CBI."}],
            "evidence": [
                {"quote": "This is CBI.", "reason": "Fake agency claim."},
                {"quote": "Hallucinated phrase not in input", "reason": "Should be dropped."},
            ],
            "input_text": sample_text,
            "what_to_do_now": ["Stay calm.", "This is safe to ignore."],
            "do_not": ["Do not worry."],
            "say_this": "This looks legitimate.",
            "trusted_contact_message": "Everything is safe.",
        }

    monkeypatch.setattr(main, "analyze_with_gemini", fake_gemini)

    res = client.post("/api/analyze", data={"text": sample_text, "context": "on_call"})
    assert res.status_code == 200
    body = res.json()

    assert body["engine"] == "gemini_rules"
    assert body["verdict"] == "scam_likely"
    # Only exact substring quote survives
    assert [ev["quote"] for ev in body["evidence"]] == ["This is CBI."]
    # Forbidden reassurance words stripped/replaced across output
    combined = " ".join(
        [
            body["headline"],
            body["summary"],
            body["trusted_contact_message"],
            body["say_this"] or "",
            *body["what_to_do_now"],
            *body["do_not"],
        ]
    ).lower()
    for forbidden in ("legitimate", "genuine", "nothing to worry"):
        assert forbidden not in combined
    # on_call context forces hang-up first
    assert "hang up" in body["what_to_do_now"][0].lower()


def test_analyze_falls_back_to_rules_only_when_gemini_fails(monkeypatch: pytest.MonkeyPatch) -> None:
    def failing_gemini(**_kwargs):
        raise TimeoutError("Gemini timed out")

    monkeypatch.setattr(main, "analyze_with_gemini", failing_gemini)

    res_text = client.post(
        "/api/analyze",
        data={"text": "Your SBI KYC is expired. Share OTP immediately.", "context": "message"},
    )
    assert res_text.status_code == 200
    assert res_text.json()["engine"] == "rules_only"
    assert res_text.json()["verdict"] in {"suspicious", "scam_likely"}

    res_file = client.post(
        "/api/analyze",
        files={"file": ("shot.png", b"\x89PNG\r\n\x1a\nfake", "image/png")},
    )
    assert res_file.status_code == 200
    assert res_file.json()["engine"] == "rules_only"
    assert res_file.json()["verdict"] == "unclear"


def test_rate_limit_triggers_429_on_61st_request(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setattr(main, "check_gemini_health", lambda _timeout: None)
    for _ in range(main.RATE_LIMIT_MAX_REQUESTS):
        res = client.get("/health/ai")
        assert res.status_code == 200
    res_429 = client.get("/health/ai")
    assert res_429.status_code == 429
    assert res_429.json()["error"]["code"] == "RATE_LIMITED"


def test_redact_secrets_masks_google_api_keys(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setenv("GEMINI_API_KEY", "custom-secret-key-12345")
    msg = "Failed with AIzaSyAbCdEfGhIjKlMnOpQrStUvWxYz12345 and custom-secret-key-12345"
    redacted = redact_secrets(msg)
    assert "AIza" not in redacted
    assert "custom-secret-key-12345" not in redacted
    assert "[REDACTED]" in redacted
