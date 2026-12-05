import { useEffect, useState } from 'react';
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
import { GlassCard, PillButton, VerdictRing } from './ui/index.js';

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

  const segments = buildHighlightedSegments(result?.input_text || '', result?.evidence || []);
  const whatsappUrl = result?.trusted_contact_message
    ? `https://wa.me/?text=${encodeURIComponent(result.trusted_contact_message)}`
    : null;

  return (
    <div className="result-stack">
      <div className="result-stagger" style={{ animationDelay: '0ms' }}>
        <PillButton variant="secondary" onClick={onReset}>
          <ChevronLeftIcon />
          <span>Check another message</span>
        </PillButton>
      </div>

      {/* Verdict Banner */}
      <div
        className={`verdict-banner verdict-banner--${result?.verdict || 'unclear'} result-stagger`}
        style={{ animationDelay: '40ms' }}
        role="status"
      >
        <VerdictIcon />
        <span>{verdict.label}</span>
      </div>

      {/* White Rounded Inner Summary Card */}
      <GlassCard
        as="section"
        variant="light"
        className="result-white-card result-stagger"
        style={{ animationDelay: '80ms' }}
        aria-labelledby="result-headline"
      >
        <div className="result-summary-top">
          <div className="ring-group">
            <VerdictRing score={score} verdict={result?.verdict} size={96} animate />

            <div className="verdict-meta">
              <div className="verdict-word">
                <span
                  className="verdict-dot"
                  style={{ backgroundColor: verdict.hex }}
                  aria-hidden="true"
                />
                <span>{verdict.label}</span>
              </div>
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

        <h1 id="result-headline" className="result-headline">
          {result?.headline}
        </h1>
        <p className="result-summary-text">{result?.summary}</p>
      </GlassCard>

      {/* Do this now */}
      {Array.isArray(result?.what_to_do_now) && result.what_to_do_now.length > 0 && (
        <GlassCard
          as="section"
          className="result-section result-stagger"
          style={{ animationDelay: '120ms' }}
        >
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
      )}

      {/* Do not */}
      {Array.isArray(result?.do_not) && result.do_not.length > 0 && (
        <GlassCard
          as="section"
          className="result-section result-stagger"
          style={{ animationDelay: '160ms' }}
        >
          <h2 className="result-section__title">Do not</h2>
          <ul className="do-not-list">
            {result.do_not.map((item, index) => (
              <li key={index}>{item}</li>
            ))}
          </ul>
        </GlassCard>
      )}

      {/* Tell someone you trust (WhatsApp + Copy) */}
      {result?.trusted_contact_message ? (
        <GlassCard
          as="section"
          className="result-section result-stagger"
          style={{ animationDelay: '200ms' }}
        >
          <h2 className="result-section__title">Tell someone you trust</h2>
          <p style={{ margin: '0 0 0.75rem', color: 'var(--silver)' }}>
            Scammers want you to stay alone. Send this message to a family member or friend right now:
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
      ) : null}

      {/* Evidence highlighted in user's text */}
      {result?.input_text && (
        <GlassCard
          as="section"
          className="result-section result-stagger"
          style={{ animationDelay: '240ms' }}
        >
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
                <div key={idx} className="evidence-reason-item">
                  <strong>&ldquo;{ev.quote}&rdquo;</strong> — {ev.reason}
                </div>
              ))}
            </div>
          )}
        </GlassCard>
      )}

      {/* Tactics */}
      {Array.isArray(result?.tactics) && result.tactics.length > 0 && (
        <GlassCard
          as="section"
          className="result-section result-stagger"
          style={{ animationDelay: '280ms' }}
        >
          <h2 className="result-section__title">Pressure tactics used</h2>
          <div className="tactics-grid">
            {result.tactics.map((t, idx) => (
              <div key={idx} className="tactic-row">
                <span className="tactic-chip">{formatTacticLabel(t.tactic)}</span>
                <span>{t.explanation}</span>
              </div>
            ))}
          </div>
        </GlassCard>
      )}

      {/* Say this (hide if null) */}
      {result?.say_this ? (
        <GlassCard
          as="section"
          className="result-section result-stagger"
          style={{ animationDelay: '320ms' }}
        >
          <h2 className="result-section__title">Say this if you are on the call</h2>
          <p className="say-this-quote">&ldquo;{result.say_this}&rdquo;</p>
        </GlassCard>
      ) : null}

      {/* Links */}
      {Array.isArray(result?.links) && result.links.length > 0 && (
        <GlassCard
          as="section"
          className="result-section result-stagger"
          style={{ animationDelay: '360ms' }}
        >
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
      )}

      {/* Help contacts */}
      {Array.isArray(result?.help_contacts) && result.help_contacts.length > 0 && (
        <GlassCard
          as="section"
          className="result-section result-stagger"
          style={{ animationDelay: '400ms' }}
        >
          <h2 className="result-section__title">Get help now</h2>
          <div className="help-cards-grid">
            {result.help_contacts.map((contact, idx) => (
              <div key={idx} className="help-contact-card">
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
              </div>
            ))}
          </div>
        </GlassCard>
      )}
    </div>
  );
}
