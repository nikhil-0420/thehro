from __future__ import annotations

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from rules import (  # noqa: E402
    analyze_with_rules,
    build_rules_only_payload,
    build_unreadable_file_payload,
    compute_verdict,
    extract_links,
)


def test_compute_verdict_boundaries() -> None:
    assert compute_verdict(0) == "unclear"
    assert compute_verdict(34) == "unclear"
    assert compute_verdict(35) == "suspicious"
    assert compute_verdict(69) == "suspicious"
    assert compute_verdict(70) == "scam_likely"
    assert compute_verdict(100) == "scam_likely"


def test_extract_links_classifies_official_lookalike_ip_and_shorteners() -> None:
    text = (
        "Official: https://sbi.co.in "
        "Fake: http://sbi-kyc-update.xyz/login "
        "IP: http://192.168.1.50/pay "
        "Short: https://bit.ly/3xFake"
    )
    links = extract_links(text)
    by_url = {item["url"]: item for item in links}

    assert by_url["https://sbi.co.in"]["risk"] == "low"
    assert by_url["http://sbi-kyc-update.xyz/login"]["risk"] == "high"
    assert by_url["http://192.168.1.50/pay"]["risk"] == "high"
    assert by_url["https://bit.ly/3xFake"]["risk"] == "medium"


def test_analyze_with_rules_detects_digital_arrest_scam() -> None:
    text = "This is CBI. You are under digital arrest, stay on the video call and do not tell anyone."
    result = analyze_with_rules(text)

    assert result["risk_score"] >= 70
    assert result["scam_type"] == "digital_arrest"
    tactic_names = {t["tactic"] for t in result["tactics"]}
    assert {"authority", "isolation", "secrecy"}.issubset(tactic_names)
    assert all(ev["quote"] in text for ev in result["evidence"])


def test_analyze_with_rules_does_not_overtrigger_on_benign_otp() -> None:
    text = "HDFC Bank: 482910 is your OTP for transaction of Rs 1,250 at Swiggy."
    result = analyze_with_rules(text)

    assert compute_verdict(result["risk_score"]) == "unclear"


def test_build_rules_only_payload_on_call_starts_with_hang_up() -> None:
    contacts = [{"name": "Helpline", "type": "call", "value": "1930", "note": "Free."}]
    payload = build_rules_only_payload(
        result_id="an_test1234",
        input_text="Share the OTP now or your KYC will be blocked.",
        input_source="text",
        context="on_call",
        help_contacts=contacts,
    )

    assert payload["engine"] == "rules_only"
    assert payload["verdict"] in {"suspicious", "scam_likely"}
    assert "hang up" in payload["what_to_do_now"][0].lower()
    assert payload["help_contacts"] == contacts


def test_build_unreadable_file_payload_returns_unclear_with_steps() -> None:
    contacts = [{"name": "Helpline", "type": "call", "value": "1930", "note": "Free."}]
    payload = build_unreadable_file_payload(
        result_id="an_file1234",
        input_source="image",
        context="message",
        help_contacts=contacts,
    )

    assert payload["engine"] == "rules_only"
    assert payload["verdict"] == "unclear"
    assert payload["risk_score"] == 0
    assert len(payload["what_to_do_now"]) >= 3
