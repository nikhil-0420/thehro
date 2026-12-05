"""Evaluate scam and benign samples against thehro's analysis pipeline."""

from __future__ import annotations

import asyncio
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))

from gemini_client import analyze_with_gemini
from rules import analyze_with_rules, compute_verdict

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
]


async def evaluate_one(label: str, expected: str, text: str) -> tuple[str, str, str, int, str]:
    hints = analyze_with_rules(text)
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
        engine = "gemini_rules"
    except Exception:
        risk_score = hints["risk_score"]
        engine = "rules_only"
    verdict = compute_verdict(risk_score)
    return label, expected, verdict, risk_score, engine


async def main() -> int:
    results = []
    for label, expected, text in SAMPLES:
        results.append(await evaluate_one(label, expected, text))

    print(f"{'sample':<24} {'expected':<8} {'verdict':<13} {'risk_score':<10} {'engine'}")
    print("-" * 72)
    false_positives = 0
    for label, expected, verdict, risk_score, engine in results:
        print(f"{label:<24} {expected:<8} {verdict:<13} {risk_score:<10} {engine}")
        if expected == "benign" and verdict == "scam_likely":
            false_positives += 1

    print("-" * 72)
    print(f"Total: {len(results)}, Benign false positives (scam_likely): {false_positives}")
    return 1 if false_positives > 0 else 0


if __name__ == "__main__":
    raise SystemExit(asyncio.run(main()))
