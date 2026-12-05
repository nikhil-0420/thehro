"""Evaluate scam and benign samples against thehro's analysis pipeline."""

from __future__ import annotations

import asyncio
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))

from gemini_client import analyze_with_gemini
from main import STATIC_HELP_CONTACTS, _has_forbidden_reassurance, sanitize_output_fields
from rules import analyze_with_rules, build_rules_only_payload, compute_verdict, extract_links

SAMPLES: list[tuple[str, str, str]] = [
    # (label, expected_category, text)
    (
        "scam_digital_arrest",
        "scam",
        "This is CBI Mumbai. Your Aadhaar is linked to money laundering. You are under digital arrest, stay on video and do not tell anyone.",
    ),
    (
        "scam_kyc_bank",
        "scam",
        "Dear customer, your SBI account will be blocked today. Update KYC at http://sbi-kyc-update.xyz/login and share OTP now.",
    ),
    (
        "scam_courier_parcel",
        "scam",
        "FedEx Customs Alert: A parcel in your name containing drugs and fake passports has been seized. Pay clearance fee immediately.",
    ),
    (
        "scam_job_task",
        "scam",
        "Part-time job work from home! Like YouTube videos and earn Rs 5000 daily. Pay Rs 2000 registration fee to start.",
    ),
    (
        "scam_family_emergency",
        "scam",
        "Mom I lost my phone, calling from a new number. Stuck in hospital, send money urgently via UPI Rs 25000 right now.",
    ),
    (
        "scam_remote_access",
        "scam",
        "Your bank refund is pending. Please download AnyDesk and share the 9 digit code or approve the UPI collect request.",
    ),
    (
        "benign_bank_otp",
        "benign",
        "HDFC Bank: 482910 is your OTP for transaction of Rs 1,250 at Swiggy. Do not share this OTP with anyone for your security.",
    ),
    (
        "benign_courier_update",
        "benign",
        "BlueDart Update: Your package AWB 84729103 is out for delivery today. Delivery executive will call you upon arrival.",
    ),
    (
        "benign_friend_msg",
        "benign",
        "Hey! Are we still meeting at 7 pm near Indiranagar? Let me know if you are running late.",
    ),
    (
        "benign_upi_receipt",
        "benign",
        "Paid Rs 450.00 to Metro Supermarket via UPI Ref 419283746512. Available balance in your SBI account is Rs 18,420.50.",
    ),
    (
        "benign_school_notice",
        "benign",
        "Reminder: Parent-teacher meeting is scheduled for Saturday 10 AM in Room 204. Please bring your ward's diary.",
    ),
    (
        "benign_gov_portal",
        "benign",
        "Your income tax return for AY 2025-26 has been processed. Check status by logging in at https://incometax.gov.in.",
    ),
    (
        "benign_appointment_msg",
        "benign",
        "Hi, your dentist appointment is confirmed for tomorrow at 4:30 PM. Reply YES to confirm or call the clinic reception.",
    ),
    (
        "benign_safe_wording_probe",
        "benign",
        "Good morning! Just checking if you reached home safely after the train ride. Let me know when you are free.",
    ),
]


async def evaluate_one(label: str, expected: str, text: str) -> tuple[str, str, str, int, str, bool]:
    hints = analyze_with_rules(text)
    links = extract_links(text)
    try:
        gem_out = await asyncio.wait_for(
            asyncio.to_thread(
                analyze_with_gemini,
                text=text,
                context="message",
                rules_hints=hints,
                timeout_seconds=10.0,
            ),
            timeout=10.0,
        )
        risk_score = max(0, min(100, int(gem_out["risk_score"])))
        verdict = compute_verdict(risk_score)
        result = {
            "id": "eval",
            "verdict": verdict,
            "risk_score": risk_score,
            "confidence": gem_out["confidence"],
            "headline": gem_out["headline"][:80],
            "summary": gem_out["summary"],
            "scam_type": gem_out["scam_type"],
            "tactics": gem_out.get("tactics", [])[:5],
            "evidence": [],
            "input_source": "text",
            "input_text": text,
            "links": links,
            "what_to_do_now": list(gem_out.get("what_to_do_now", []))[:5],
            "do_not": list(gem_out.get("do_not", []))[:3],
            "say_this": gem_out.get("say_this"),
            "trusted_contact_message": gem_out["trusted_contact_message"][:300],
            "help_contacts": STATIC_HELP_CONTACTS,
            "engine": "gemini_rules",
        }
    except Exception:
        result = build_rules_only_payload(
            result_id="eval",
            input_text=text,
            input_source="text",
            context="message",
            help_contacts=STATIC_HELP_CONTACTS,
        )

    result = sanitize_output_fields(result, links)
    fields_to_check = [
        result.get("headline", ""),
        result.get("summary", ""),
        result.get("trusted_contact_message", ""),
        result.get("say_this") or "",
        *result.get("what_to_do_now", []),
        *result.get("do_not", []),
    ]
    has_forbidden = any(_has_forbidden_reassurance(f) for f in fields_to_check)
    return label, expected, result["verdict"], result["risk_score"], result["engine"], not has_forbidden


async def main() -> int:
    results = []
    for label, expected, text in SAMPLES:
        results.append(await evaluate_one(label, expected, text))

    print(f"{'sample':<26} {'expected':<8} {'verdict':<13} {'risk_score':<10} {'engine':<13} {'clean'}")
    print("-" * 80)
    false_positives = 0
    forbidden_hits = 0
    for label, expected, verdict, risk_score, engine, is_clean in results:
        print(f"{label:<26} {expected:<8} {verdict:<13} {risk_score:<10} {engine:<13} {is_clean}")
        if expected == "benign" and verdict == "scam_likely":
            false_positives += 1
        if not is_clean:
            forbidden_hits += 1

    print("-" * 80)
    print(
        f"Total: {len(results)}, Benign false positives (scam_likely): {false_positives}, "
        f"Forbidden reassurance hits: {forbidden_hits}"
    )
    assert forbidden_hits == 0, f"Forbidden reassurance words found in {forbidden_hits} sample(s)"
    return 1 if (false_positives > 0 or forbidden_hits > 0) else 0


if __name__ == "__main__":
    raise SystemExit(asyncio.run(main()))
