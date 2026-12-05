import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangleIcon,
  CheckIcon,
  ChevronLeftIcon,
  CopyIcon,
  ExternalLinkIcon,
  HelpCircleIcon,
  PhoneIcon,
  ShieldAlertIcon,
  VolumeIcon,
} from './Icons.jsx';
import {
  Chip,
  GlassCard,
  PillButton,
  Reveal,
  SpotlightCard,
  VerdictRing,
} from './ui/index.js';

const VERDICT_META = {
  scam_likely: {
    label: 'Scam likely',
    hex: '#FF5A5F',
    Icon: ShieldAlertIcon,
  },
  suspicious: {
    label: 'Suspicious',
    hex: '#F5B544',
    Icon: AlertTriangleIcon,
  },
  unclear: {
    label: 'Unclear — stay careful',
    hex: '#AAB0C4',
    Icon: HelpCircleIcon,
  },
};

const SCAM_TYPE_LABELS = {
  digital_arrest: 'Digital arrest scam',
  kyc_bank: 'KYC or bank scam',
  courier_parcel: 'Courier or parcel scam',
  job_investment: 'Fake job or investment offer',
  family_voice_clone: 'Family voice clone scam',
  fake_link_website: 'Fake link or website',
  other: 'Suspicious scam attempt',
  none_detected: 'No clear scam type detected',
};

function formatTacticLabel(tactic) {
  return String(tactic || '')
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

/**
 * Splits `inputText` into plain-text segments with exact `quote` substrings marked.
 * Never uses HTML string injection or dangerouslySetInnerHTML.
 */
function buildHighlightedSegments(inputText, evidenceList) {
  if (!inputText) return [];
  const quotes = (evidenceList || [])
    .map((item) => item?.quote)
    .filter((q) => typeof q === 'string' && q.length > 0);

  if (quotes.length === 0) {
    return [{ text: inputText, highlighted: false }];
  }

  const matches = [];
  for (const quote of quotes) {
    let searchFrom = 0;
    while (searchFrom < inputText.length) {
      const idx = inputText.indexOf(quote, searchFrom);
      if (idx === -1) break;
      matches.push({ start: idx, end: idx + quote.length });
      searchFrom = idx + quote.length;
    }
  }

  if (matches.length === 0) {
    return [{ text: inputText, highlighted: false }];
  }

  matches.sort((a, b) => a.start - b.start || b.end - a.end);

  const merged = [];
  for (const m of matches) {
    const last = merged[merged.length - 1];
    if (!last || m.start >= last.end) {
      merged.push({ ...m });
    } else if (m.end > last.end) {
      last.end = m.end;
    }
  }

  const segments = [];
  let cursor = 0;
  for (const m of merged) {
    if (m.start > cursor) {
      segments.push({ text: inputText.slice(cursor, m.start), highlighted: false });
    }
    segments.push({ text: inputText.slice(m.start, m.end), highlighted: true });
    cursor = m.end;
  }
  if (cursor < inputText.length) {
    segments.push({ text: inputText.slice(cursor), highlighted: false });
  }

  return segments;
}

export function ResultView({ result, onReset }) {
  const verdict = VERDICT_META[result?.verdict] || VERDICT_META.unclear;
  const VerdictIcon = verdict.Icon;
  const score = Math.max(0, Math.min(100, Number(result?.risk_score) || 0));

  const [isSpeaking, setIsSpeaking] = useState(false);
  const [copied, setCopied] = useState(false);
  const [reportCopied, setReportCopied] = useState(false);

  useEffect(() => {
    return () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const speechSupported =
    typeof window !== 'undefined' && 'speechSynthesis' in window;

  const handleReadAloud = () => {
    if (!speechSupported) return;
    if (isSpeaking) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
      return;
    }

    window.speechSynthesis.cancel();
    const stepsText = Array.isArray(result?.what_to_do_now)
      ? `Do this now: ${result.what_to_do_now.join(' ')}`
      : '';
    const spokenText = `${verdict.label}. ${result?.headline || ''} ${result?.summary || ''} ${stepsText}`;

    const utterance = new SpeechSynthesisUtterance(spokenText);
    utterance.lang = 'en-IN';
    utterance.rate = 0.95;
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);

    setIsSpeaking(true);
    window.speechSynthesis.speak(utterance);
  };

  const handleCopyTrusted = async () => {
    const msg = result?.trusted_contact_message || '';
    if (!msg || !navigator?.clipboard) return;
    try {
      await navigator.clipboard.writeText(msg);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard failures silently
    }
  };

  const handleCopy1930Report = async () => {
    if (!navigator?.clipboard) return;
    const now = new Date().toLocaleString('en-IN');
    const scamTypeLabel =
      SCAM_TYPE_LABELS[result?.scam_type] || 'Suspicious scam attempt';
    const rawText = (result?.input_text || '').trim();
    const senderText =
      rawText.length > 600 ? `${rawText.slice(0, 600)}...` : rawText || 'Not provided';
    const linksList = Array.isArray(result?.links) && result.links.length > 0
      ? result.links.map((l) => l.url).filter(Boolean).join(', ')
      : 'None';

    const reportText = [
      `Date & time: ${now}`,
      `Scam type: ${scamTypeLabel}`,
      `What the sender said: ${senderText}`,
      `Links found: ${linksList}`,
      'Reported via thehro',
    ].join('\n');

    try {
      await navigator.clipboard.writeText(reportText);
      setReportCopied(true);
      setTimeout(() => setReportCopied(false), 2000);
    } catch {
      // Ignore clipboard failures silently
    }
  };

  const segments = useMemo(
    () => buildHighlightedSegments(result?.input_text || '', result?.evidence || []),
    [result?.input_text, result?.evidence]
  );
  const whatsappUrl = result?.trusted_contact_message
    ? `https://wa.me/?text=${encodeURIComponent(result.trusted_contact_message)}`
    : null;

  const engineNote =
    result?.engine === 'rules_only'
      ? 'Our AI was busy, so we used built-in scam rules. Treat this as a careful first check.'
      : 'AI reading plus built-in scam rules.';

  return (
    <>
      <div className="result-stack">
        <Reveal index={0} delayMs={60}>
          <div className="result-topbar">
            <PillButton variant="secondary" onClick={onReset}>
              <ChevronLeftIcon />
              <span>Check another message</span>
            </PillButton>
            <span className="result-privacy-tag">Nothing you share is stored</span>
          </div>
        </Reveal>

        {/* Verdict Hero Card (strong glass) + White Inner Card */}
        <Reveal index={1} delayMs={60}>
          <GlassCard variant="strong" className="result-hero-glass">
            <div
              className={`verdict-banner verdict-banner--${result?.verdict || 'unclear'}`}
              role="status"
            >
              <VerdictIcon />
              <span>{verdict.label}</span>
              <span className="verdict-banner__score">Risk score {score} / 100</span>
            </div>

            <GlassCard
              as="section"
              variant="light"
              className="result-white-card"
              aria-labelledby="result-headline"
            >
              <div className="result-summary-top">
                <div className="ring-group">
                  <VerdictRing score={score} verdict={result?.verdict} size={108} animate />

                  <div className="verdict-meta">
                    <div className="verdict-word">
                      <span
                        className="verdict-dot"
                        style={{ backgroundColor: verdict.hex }}
                        aria-hidden="true"
                      />
                      <span>{verdict.label}</span>
                    </div>
                    <h1 id="result-headline" className="result-headline">
                      {result?.headline}
                    </h1>
                    <p className="result-engine-note">
                      <strong>How we checked this:</strong> {engineNote}
                    </p>
                  </div>
                </div>

                {speechSupported ? (
                  <PillButton
                    variant="black"
                    onClick={handleReadAloud}
                    aria-pressed={isSpeaking}
                  >
                    <VolumeIcon />
                    <span>{isSpeaking ? 'Stop reading' : 'Read aloud'}</span>
                  </PillButton>
                ) : null}
              </div>

              <p className="result-summary-text">{result?.summary}</p>
            </GlassCard>
          </GlassCard>
        </Reveal>

        {/* Row 1: Do this now + (Do not & Say this) */}
        <div className="result-bento-row">
          {Array.isArray(result?.what_to_do_now) && result.what_to_do_now.length > 0 && (
            <Reveal index={2} delayMs={60}>
              <GlassCard as="section" className="result-section result-section--full">
                <span className="step-label">01. Action plan</span>
                <h2 className="result-section__title">Do this now</h2>
                <ol className="steps-list">
                  {result.what_to_do_now.map((step, index) => (
                    <li key={index} className="steps-list__item">
                      <span className="steps-list__num">
                        {String(index + 1).padStart(2, '0')}.
                      </span>
                      <span>{step}</span>
                    </li>
                  ))}
                </ol>
              </GlassCard>
            </Reveal>
          )}

          <div className="result-side-stack">
            {Array.isArray(result?.do_not) && result.do_not.length > 0 && (
              <Reveal index={3} delayMs={60}>
                <GlassCard as="section" className="result-section">
                  <span className="step-label">02. Avoid</span>
                  <h2 className="result-section__title">Do not</h2>
                  <ul className="do-not-list">
                    {result.do_not.map((item, index) => (
                      <li key={index}>{item}</li>
                    ))}
                  </ul>
                </GlassCard>
              </Reveal>
            )}

            {result?.say_this ? (
              <Reveal index={4} delayMs={60}>
                <GlassCard as="section" className="result-section result-say-card">
                  <span className="step-label">If you are on the call</span>
                  <h2 className="result-section__title">Say this</h2>
                  <p className="say-this-quote">&ldquo;{result.say_this}&rdquo;</p>
                </GlassCard>
              </Reveal>
            ) : null}
          </div>
        </div>

        {/* Row 2: Tell someone you trust + Evidence */}
        <div className="result-bento-row result-bento-row--equal">
          {result?.trusted_contact_message ? (
            <Reveal index={5} delayMs={60}>
              <GlassCard as="section" className="result-section result-section--full">
                <span className="step-label">03. Break isolation</span>
                <h2 className="result-section__title">Tell someone you trust</h2>
                <p style={{ margin: '0 0 0.85rem', color: 'var(--silver)' }}>
                  Scammers want you to stay alone. Send this to family or a friend right now:
                </p>
                <div className="evidence-box" style={{ marginBottom: 0 }}>
                  {result.trusted_contact_message}
                </div>
                <div className="trusted-actions">
                  {whatsappUrl ? (
                    <PillButton
                      as="a"
                      variant="primary"
                      href={whatsappUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      <span>Send on WhatsApp</span>
                      <ExternalLinkIcon />
                    </PillButton>
                  ) : null}
                  <PillButton variant="secondary" onClick={handleCopyTrusted}>
                    {copied ? <CheckIcon /> : <CopyIcon />}
                    <span>{copied ? 'Copied' : 'Copy message'}</span>
                  </PillButton>
                </div>
              </GlassCard>
            </Reveal>
          ) : null}

          {result?.input_text && (
            <Reveal index={6} delayMs={60}>
              <GlassCard as="section" className="result-section result-section--full">
                <span className="step-label">04. Signals</span>
                <h2 className="result-section__title">What we checked</h2>
                <div className="evidence-box">
                  {segments.map((seg, idx) =>
                    seg.highlighted ? (
                      <mark key={idx} className="evidence-mark">
                        {seg.text}
                      </mark>
                    ) : (
                      <span key={idx}>{seg.text}</span>
                    )
                  )}
                </div>
                {Array.isArray(result?.evidence) && result.evidence.length > 0 && (
                  <div className="evidence-reasons">
                    {result.evidence.map((ev, idx) => (
                      <SpotlightCard key={idx} className="evidence-spotlight-item">
                        <strong>&ldquo;{ev.quote}&rdquo;</strong>
                        <span>{ev.reason}</span>
                      </SpotlightCard>
                    ))}
                  </div>
                )}
              </GlassCard>
            </Reveal>
          )}
        </div>

        {/* Tactics as 2-column SpotlightCards */}
        {Array.isArray(result?.tactics) && result.tactics.length > 0 && (
          <Reveal index={7} delayMs={60}>
            <GlassCard as="section" className="result-section">
              <h2 className="result-section__title">Pressure tactics used</h2>
              <div className="tactics-grid tactics-grid--two">
                {result.tactics.map((t, idx) => (
                  <SpotlightCard key={idx} className="tactic-spotlight-card">
                    <Chip as="span" className="tactic-chip-static">
                      {formatTacticLabel(t.tactic)}
                    </Chip>
                    <span>{t.explanation}</span>
                  </SpotlightCard>
                ))}
              </div>
            </GlassCard>
          </Reveal>
        )}

        {/* Links */}
        {Array.isArray(result?.links) && result.links.length > 0 && (
          <Reveal index={8} delayMs={60}>
            <GlassCard as="section" className="result-section">
              <h2 className="result-section__title">Links found</h2>
              <div className="links-list">
                {result.links.map((link, idx) => (
                  <div key={idx} className="link-item">
                    <span className="link-item__url">{link.url}</span>
                    <span>
                      Risk: <strong>{link.risk}</strong> — {link.reason}
                    </span>
                  </div>
                ))}
              </div>
            </GlassCard>
          </Reveal>
        )}

        {/* Help contacts as 3-column SpotlightCards */}
        {Array.isArray(result?.help_contacts) && result.help_contacts.length > 0 && (
          <Reveal index={9} delayMs={60}>
            <GlassCard as="section" className="result-section">
              <h2 className="result-section__title">Get help now</h2>
              <div className="help-cards-grid">
                {result.help_contacts.map((contact, idx) => (
                  <SpotlightCard key={idx} className="help-contact-card">
                    <div>
                      <h3 className="help-contact-card__name">{contact.name}</h3>
                      <p className="help-contact-card__note">{contact.note}</p>
                    </div>
                    {contact.type === 'call' ? (
                      <PillButton as="a" variant="primary" href={`tel:${contact.value}`}>
                        <PhoneIcon />
                        <span>Call {contact.value}</span>
                      </PillButton>
                    ) : contact.type === 'link' ? (
                      <PillButton
                        as="a"
                        variant="secondary"
                        href={contact.value}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        <span>Open portal</span>
                        <ExternalLinkIcon />
                      </PillButton>
                    ) : (
                      <p style={{ margin: 0, color: 'var(--white)', fontWeight: 600 }}>
                        {contact.value}
                      </p>
                    )}
                  </SpotlightCard>
                ))}
              </div>

              <div className="report-1930-box">
                <PillButton variant="secondary" onClick={handleCopy1930Report}>
                  {reportCopied ? <CheckIcon /> : <CopyIcon />}
                  <span>{reportCopied ? 'Copied' : 'Copy report for 1930'}</span>
                </PillButton>
                <p className="report-1930-note">
                  Keep your screenshots and the number that contacted you.
                </p>
              </div>
            </GlassCard>
          </Reveal>
        )}
      </div>

      {/* Sticky mobile bottom action bar */}
      <div className="mobile-action-bar" role="region" aria-label="Quick emergency actions">
        <PillButton as="a" variant="primary" href="tel:1930" className="mobile-action-bar__btn">
          <PhoneIcon />
          <span>Call 1930</span>
        </PillButton>
        {whatsappUrl ? (
          <PillButton
            as="a"
            variant="secondary"
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="mobile-action-bar__btn"
          >
            <span>Alert someone you trust</span>
          </PillButton>
        ) : null}
      </div>
    </>
  );
}
