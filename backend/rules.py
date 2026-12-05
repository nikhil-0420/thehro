from __future__ import annotations

import re
from dataclasses import dataclass
from typing import Any
from urllib.parse import urlparse

VALID_TACTICS = {
    "urgency",
    "authority",
    "fear",
    "secrecy",
    "isolation",
    "payment_demand",
    "too_good_to_be_true",
}

VALID_SCAM_TYPES = {
    "digital_arrest",
    "kyc_bank",
    "courier_parcel",
    "job_investment",
    "family_voice_clone",
    "fake_link_website",
    "other",
    "none_detected",
}

OFFICIAL_DOMAINS = frozenset({
    "sbi.co.in",
    "onlinesbi.sbi",
    "hdfcbank.com",
    "icicibank.com",
    "axisbank.com",
    "kotak.com",
    "pnbindia.in",
    "bankofbaroda.in",
    "rbi.org.in",
    "npci.org.in",
    "uidai.gov.in",
    "digilocker.gov.in",
    "incometax.gov.in",
    "cybercrime.gov.in",
    "indiapost.gov.in",
    "bluedart.com",
    "delhivery.com",
    "dhl.com",
    "fedex.com",
})

SUSPICIOUS_TLDS = (".xyz", ".top", ".buzz", ".click", ".tk", ".ml", ".ga", ".cf", ".gq", ".icu", ".vip", ".loan", ".work")
SHORTENER_DOMAINS = frozenset({"bit.ly", "tinyurl.com", "t.co", "goo.gl", "ow.ly", "is.gd", "buff.ly", "rb.gy", "cutt.ly", "shorturl.at"})
BRAND_KEYWORDS = ("sbi", "hdfc", "icici", "axis", "kotak", "pnb", "rbi", "upi", "paytm", "phonepe", "gpay", "kyc", "uidai", "aadhaar", "pan", "epfo", "indpost", "indiapost", "fedex", "dhl", "bluedart", "cbi", "police", "trai", "income-tax", "incometax")

URL_RE = re.compile(r"(?:https?://|www\.)[^\s<>\"'()]+", re.IGNORECASE)
IPV4_HOST_RE = re.compile(r"\d{1,3}(?:\.\d{1,3}){3}")
BRAND_HOST_RE = re.compile("|".join(re.escape(b) for b in BRAND_KEYWORDS))


@dataclass(frozen=True)
class SignalRule:
    pattern: re.Pattern[str]
    scam_type: str
    tactic: str
    weight: int
    tactic_explanation: str
    evidence_reason: str


RULES: tuple[SignalRule, ...] = (
    # Digital arrest / fake CBI-police-ED-TRAI
    SignalRule(
        re.compile(r"\bdigital\s+arrest\b", re.IGNORECASE),
        "digital_arrest",
        "authority",
        45,
        "Uses fake 'digital arrest' claim.",
        "Digital arrest does not exist in Indian law.",
    ),
    SignalRule(
        re.compile(r"\b(?:cbi|ed|enforcement\s+directorate|ncb|narcotics|cyber\s+crime|crime\s+branch|mumbai\s+police|delhi\s+police|trai|supreme\s+court)\b", re.IGNORECASE),
        "digital_arrest",
        "authority",
        30,
        "Pretends to be police, CBI, ED, or government agency.",
        "Real agencies never demand money or arrest on calls.",
    ),
    SignalRule(
        re.compile(r"\b(?:arrest\s+warrant|non[- ]?bailable|money\s+laundering|aadhaar\s+(?:misused|linked|blocked)|sim\s+(?:block|disconnect)|pmla)\b", re.IGNORECASE),
        "digital_arrest",
        "fear",
        30,
        "Threatens arrest, warrant, or legal action.",
        "Scammers use legal threats to create panic.",
    ),
    # Isolation & secrecy
    SignalRule(
        re.compile(r"\b(?:do\s+not|don'?t)\s+(?:tell|inform|share\s+with|talk\s+to)\s+(?:anyone|family|friends|police|anybody)\b", re.IGNORECASE),
        "digital_arrest",
        "secrecy",
        30,
        "Tells you to keep this secret from family.",
        "Scammers isolate you so no one can stop you.",
    ),
    SignalRule(
        re.compile(r"\b(?:stay\s+on\s+(?:the\s+)?(?:call|line|video)|do\s+not\s+(?:hang\s+up|disconnect|cut\s+the\s+call)|keep\s+(?:your\s+)?camera\s+on)\b", re.IGNORECASE),
        "digital_arrest",
        "isolation",
        30,
        "Orders you to stay on the call or video.",
        "Keeping you on the line stops you from verifying.",
    ),
    # KYC & Bank / OTP / UPI / Remote access
    SignalRule(
        re.compile(r"\b(?:kyc\s+(?:update|pending|expired|suspend|verify)|pan\s+(?:card\s+)?(?:update|block)|account\s+(?:will\s+be\s+)?(?:blocked|frozen|suspended))\b", re.IGNORECASE),
        "kyc_bank",
        "fear",
        30,
        "Claims your bank account or KYC will be blocked.",
        "Banks do not ask for urgent KYC via random links.",
    ),
    SignalRule(
        re.compile(r"\b(?:share\s+(?:the\s+)?otp|send\s+(?:the\s+)?otp|enter\s+(?:your\s+)?upi\s+pin|approve\s+(?:the\s+)?(?:upi|collect)\s+request|scan\s+(?:this\s+)?qr\s+to\s+receive)\b", re.IGNORECASE),
        "kyc_bank",
        "payment_demand",
        40,
        "Asks for OTP, UPI PIN, or QR scan.",
        "Never share OTPs or enter UPI PIN to receive money.",
    ),
    SignalRule(
        re.compile(r"\b(?:anydesk|teamviewer|quicksupport|rustdesk|screen\s*share|remote\s+access)\b", re.IGNORECASE),
        "kyc_bank",
        "payment_demand",
        40,
        "Asks you to install a remote-access app.",
        "Remote-access apps let scammers control your phone.",
    ),
    SignalRule(
        re.compile(r"\b(?:safe\s+account|rbi\s+verification\s+account|security\s+deposit|refundable\s+verification)\b", re.IGNORECASE),
        "kyc_bank",
        "payment_demand",
        40,
        "Asks you to transfer money to a 'safe account'.",
        "There is no government or RBI 'safe account'.",
    ),
    # Courier & Parcel
    SignalRule(
        re.compile(r"\b(?:fedex|dhl|blue\s*dart|india\s*post|customs\s+clearance|parcel|package)\b.{0,50}\b(?:drugs|contraband|illegal|seized|held|customs|fee)\b", re.IGNORECASE),
        "courier_parcel",
        "fear",
        35,
        "Claims a parcel in your name has illegal items.",
        "Fake parcel drugs claims are a common scam script.",
    ),
    SignalRule(
        re.compile(r"\b(?:drugs|mdma|passport|fake\s+id).{0,40}\b(?:parcel|courier|package|fedex|dhl)\b", re.IGNORECASE),
        "courier_parcel",
        "fear",
        35,
        "Links your name to a seized parcel.",
        "Scammers invent illegal parcels to frighten victims.",
    ),
    # Job & Investment
    SignalRule(
        re.compile(r"\b(?:part[- ]?time\s+job|work\s+from\s+home|like\s+(?:youtube\s+)?videos|telegram\s+task|daily\s+(?:income|earning)|guaranteed\s+returns?|double\s+your\s+money)\b", re.IGNORECASE),
        "job_investment",
        "too_good_to_be_true",
        35,
        "Promises easy money or guaranteed high returns.",
        "Easy-task jobs and guaranteed returns are classic traps.",
    ),
    SignalRule(
        re.compile(r"\b(?:registration\s+fee|joining\s+fee|processing\s+fee|recharge\s+task|prepaid\s+task|vip\s+task)\b", re.IGNORECASE),
        "job_investment",
        "payment_demand",
        35,
        "Asks you to pay a fee or recharge to earn.",
        "Real jobs never ask you to pay first.",
    ),
    # Family voice clone / emergency impersonation
    SignalRule(
        re.compile(r"\b(?:send\s+money\s+(?:now|urgently|fast)|new\s+number|lost\s+my\s+phone|stuck\s+in\s+(?:hospital|police\s+station|accident)|mom|dad|son|daughter|brother|sister)\b.{0,50}\b(?:upi|gpay|phonepe|paytm|transfer|rs\.?|inr|₹)\b", re.IGNORECASE),
        "family_voice_clone",
        "urgency",
        35,
        "Urgent money request pretending to be family.",
        "Always call your family member's saved number first.",
    ),
    # Electricity disconnection scam
    SignalRule(
        re.compile(r"\b(?:electricity|power|meter)\b.{0,40}\b(?:disconnect(?:ed)?|cut\s+off)\b", re.IGNORECASE),
        "other",
        "fear",
        40,
        "Threatens sudden electricity disconnection.",
        "Electricity boards do not disconnect power via random calls.",
    ),
    # Lottery / prize scam
    SignalRule(
        re.compile(r"\b(?:won|winner|lucky\s+draw|lottery|prize\s+money)\b.{0,60}\b(?:processing\s+fee|claim|tax|fee|rs\.?|inr)\b", re.IGNORECASE),
        "job_investment",
        "too_good_to_be_true",
        40,
        "Claims you won a prize and asks for a fee.",
        "Real prizes never ask you to pay a fee to claim.",
    ),
    # Fake loan app extortion / blackmail
    SignalRule(
        re.compile(r"\b(?:edited\s+photos|morphed\s+photos|all\s+(?:your\s+)?(?:phone\s+)?contacts|defame)\b", re.IGNORECASE),
        "other",
        "fear",
        45,
        "Threatens to harass contacts unless you pay.",
        "Fake loan apps use blackmail to force payments.",
    ),
    # Urgency & deadlines
    SignalRule(
        re.compile(r"\b(?:within\s+\d+\s+(?:minutes?|hours?)|immediately|right\s+now|urgent(?:ly)?|last\s+warning|final\s+notice|today\s+only)\b", re.IGNORECASE),
        "other",
        "urgency",
        20,
        "Pushes an urgent deadline so you cannot think.",
        "Artificial deadlines stop you from checking with others.",
    ),
)


def compute_verdict(risk_score: int) -> str:
    if risk_score >= 70:
        return "scam_likely"
    if risk_score >= 35:
        return "suspicious"
    return "unclear"


def extract_links(text: str) -> list[dict[str, str]]:
    """Extract URLs from text and assess lookalike/non-official risk."""
    if not text:
        return []
    seen: set[str] = set()
    links: list[dict[str, str]] = []
    for match in URL_RE.finditer(text):
        raw_url = match.group(0).rstrip(".,;:!?)\"'")
        if raw_url in seen:
            continue
        seen.add(raw_url)
        parsed = urlparse(raw_url if raw_url.startswith("http") else f"http://{raw_url}")
        host = (parsed.hostname or "").lower()
        if not host:
            continue

        is_official = any(host == dom or host.endswith(f".{dom}") for dom in OFFICIAL_DOMAINS)
        if is_official:
            links.append({"url": raw_url, "risk": "low", "reason": "Matches a known official domain."})
            continue

        has_brand = bool(BRAND_HOST_RE.search(host))
        has_bad_tld = host.endswith(SUSPICIOUS_TLDS)
        is_shortener = host in SHORTENER_DOMAINS
        is_ip = bool(IPV4_HOST_RE.fullmatch(host))

        if has_brand or has_bad_tld or is_ip:
            reason = (
                "Lookalike domain impersonating a bank or agency."
                if has_brand
                else "Suspicious website address or raw IP link."
            )
            links.append({"url": raw_url, "risk": "high", "reason": reason})
        elif is_shortener or parsed.scheme == "http":
            links.append(
                {
                    "url": raw_url,
                    "risk": "medium",
                    "reason": "Shortened or unencrypted link; destination is hidden.",
                }
            )
        else:
            links.append(
                {
                    "url": raw_url,
                    "risk": "medium",
                    "reason": "Unverified external link; do not log in through it.",
                }
            )
    return links[:10]


def analyze_with_rules(text: str) -> dict[str, Any]:
    """Run deterministic Indian scam rules on text. Never logs or stores text."""
    links = extract_links(text)
    tactics_map: dict[str, str] = {}
    evidence: list[dict[str, str]] = []
    seen_quotes: set[str] = set()
    scam_scores: dict[str, int] = {}
    total_score = 0

    for rule in RULES:
        match = rule.pattern.search(text)
        if not match:
            continue
        quote = match.group(0).strip()
        total_score += rule.weight
        if rule.scam_type != "other":
            scam_scores[rule.scam_type] = scam_scores.get(rule.scam_type, 0) + rule.weight
        if rule.tactic not in tactics_map and len(tactics_map) < 5:
            tactics_map[rule.tactic] = rule.tactic_explanation
        if quote and quote not in seen_quotes and len(evidence) < 5:
            seen_quotes.add(quote)
            evidence.append({"quote": quote, "reason": rule.evidence_reason})

    high_links = [lnk for lnk in links if lnk["risk"] == "high"]
    med_links = [lnk for lnk in links if lnk["risk"] == "medium"]
    if high_links:
        total_score += 35
        scam_scores["fake_link_website"] = scam_scores.get("fake_link_website", 0) + 35
        if "authority" not in tactics_map and len(tactics_map) < 5:
            tactics_map["authority"] = "Uses a lookalike link pretending to be official."
        url_quote = high_links[0]["url"]
        if url_quote in text and url_quote not in seen_quotes and len(evidence) < 5:
            seen_quotes.add(url_quote)
            evidence.append({"quote": url_quote, "reason": "Not an official bank or government website."})
    elif med_links:
        total_score += 15
        scam_scores["fake_link_website"] = scam_scores.get("fake_link_website", 0) + 15

    risk_score = min(100, total_score)
    if scam_scores:
        scam_type = max(scam_scores.items(), key=lambda item: item[1])[0]
    elif risk_score >= 20:
        scam_type = "other"
    else:
        scam_type = "none_detected"

    tactics = [{"tactic": k, "explanation": v} for k, v in tactics_map.items()]

    return {
        "risk_score": risk_score,
        "scam_type": scam_type,
        "tactics": tactics,
        "evidence": evidence,
        "links": links,
    }


def build_rules_only_payload(
    *,
    result_id: str,
    input_text: str,
    input_source: str,
    context: str,
    help_contacts: list[dict[str, str]],
) -> dict[str, Any]:
    """Build a complete contract-compliant response using only deterministic rules."""
    rules_out = analyze_with_rules(input_text)
    risk_score: int = rules_out["risk_score"]
    verdict = compute_verdict(risk_score)
    scam_type: str = rules_out["scam_type"]

    if verdict == "scam_likely":
        confidence = "high"
        headline = "This is almost certainly a scam."
    elif verdict == "suspicious":
        confidence = "medium"
        headline = "This looks suspicious. Pause before you act."
    else:
        confidence = "low"
        headline = "No clear signs of a scam, but stay careful."

    summaries = {
        "digital_arrest": "No real police, CBI, or ED officer arrests people on a call or asks for money.",
        "kyc_bank": "Real banks never ask for OTPs, UPI PINs, or remote-access apps over messages or calls.",
        "courier_parcel": "Scammers invent fake seized parcels with drugs to scare you into paying.",
        "job_investment": "Real jobs and investments never ask you to pay fees to unlock earnings.",
        "family_voice_clone": "Scammers copy voices or pretend to be family in trouble. Always call back directly.",
        "fake_link_website": "This message contains a suspicious link that does not match an official website.",
        "other": "This message uses pressure tactics commonly seen in scams. Pause and verify independently.",
        "none_detected": "No obvious scam phrases matched, but never share OTPs, PINs, or money without verifying.",
    }

    what_to_do_now: list[str] = []
    if context == "on_call":
        what_to_do_now.append("Hang up or end the call right now.")
    else:
        what_to_do_now.append("Stop and do not reply or click any link.")

    what_to_do_now.extend(
        [
            "Do not send money, share OTPs, or install any app.",
            "Call a family member or trusted friend to double-check.",
            "Verify only through your official bank app or 1930.",
        ]
    )

    do_not = [
        "Do not transfer money to any 'safe account'.",
        "Do not share OTPs, PINs, or your screen.",
        "Do not stay isolated or keep this secret.",
    ]

    say_this = (
        "I am hanging up now and will verify through the official number."
        if context == "on_call" or scam_type in {"digital_arrest", "family_voice_clone"}
        else None
    )

    trusted_contact_message = (
        "I just got a suspicious message or call asking for urgent action or money. "
        "Please call me right now before I do anything."
    )

    return {
        "id": result_id,
        "verdict": verdict,
        "risk_score": risk_score,
        "confidence": confidence,
        "headline": headline,
        "summary": summaries.get(scam_type, summaries["other"]),
        "scam_type": scam_type,
        "tactics": rules_out["tactics"],
        "evidence": rules_out["evidence"],
        "input_source": input_source,
        "input_text": input_text,
        "links": rules_out["links"],
        "what_to_do_now": what_to_do_now[:5],
        "do_not": do_not[:3],
        "say_this": say_this,
        "trusted_contact_message": trusted_contact_message[:300],
        "help_contacts": help_contacts,
        "engine": "rules_only",
    }


def build_unreadable_file_payload(
    *,
    result_id: str,
    input_source: str,
    context: str,
    help_contacts: list[dict[str, str]],
) -> dict[str, Any]:
    """Fallback 200 response when Gemini fails or times out on a file-only request."""
    what_to_do_now: list[str] = []
    if context == "on_call":
        what_to_do_now.append("Hang up or end the call right now.")
    what_to_do_now.extend(
        [
            "Paste the text of the message instead.",
            "Do not send money, share OTPs, or click links.",
            "Call someone you trust to double-check.",
        ]
    )

    return {
        "id": result_id,
        "verdict": "unclear",
        "risk_score": 0,
        "confidence": "low",
        "headline": "We couldn't read this file.",
        "summary": "We could not extract text from this file right now. If someone is pressuring you, pause and verify first.",
        "scam_type": "none_detected",
        "tactics": [],
        "evidence": [],
        "input_source": input_source,
        "input_text": "",
        "links": [],
        "what_to_do_now": what_to_do_now[:5],
        "do_not": [
            "Do not send money or share OTPs.",
            "Do not click any link until you verify.",
        ],
        "say_this": "I am hanging up now and will verify through the official number."
        if context == "on_call"
        else None,
        "trusted_contact_message": (
            "I received a suspicious message or call and want to double-check before acting. "
            "Please call me when you can."
        ),
        "help_contacts": help_contacts,
        "engine": "rules_only",
    }
