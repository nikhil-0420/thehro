import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { analyzeInput, STATIC_HELP_CONTACTS, USE_MOCK } from '../api/index.js';
import { isLiveRecordingSupported, startLiveRecorder } from '../lib/liveRecorder.js';
import {
  AlertTriangleIcon,
  ArrowRightIcon,
  ChevronLeftIcon,
  ExternalLinkIcon,
  MicIcon,
  PhoneIcon,
  ShieldAlertIcon,
} from './Icons.jsx';
import { Chip, GlassCard, PillButton, SpotlightCard } from './ui/index.js';

const AUTO_STOP_MS = 5 * 60 * 1000; // 5 minutes
const MOCK_STEP_MS = 10_000; // 10 seconds

const MOCK_CHUNKS = [
  {
    risk_score: 10,
    verdict: 'unclear',
    input_text: 'Hello, I am calling from courier service about your parcel.',
    tactics: [],
    trusted_contact_message:
      'I am on a suspicious call right now. Please call me immediately.',
  },
  {
    risk_score: 40,
    verdict: 'suspicious',
    input_text:
      'There is an issue with your KYC. You must stay on the line to verify.',
    tactics: [
      {
        tactic: 'isolation',
        explanation: 'Tells you to stay on the line.',
      },
      {
        tactic: 'urgency',
        explanation: 'Pressures you to verify immediately.',
      },
    ],
    trusted_contact_message:
      'Someone is pressuring me to stay on a call for KYC verification. Please call me.',
  },
  {
    risk_score: 75,
    verdict: 'scam_likely',
    input_text:
      'This is CBI. You are under digital arrest, do not tell anyone.',
    tactics: [
      {
        tactic: 'authority',
        explanation: 'Pretends to be CBI officers.',
      },
      {
        tactic: 'secrecy',
        explanation: 'Tells you not to tell anyone.',
      },
    ],
    trusted_contact_message:
      'I think someone is trying to scam me right now, pretending to be CBI. Please call me immediately. I am not sending any money.',
  },
];

function formatTacticLabel(tactic) {
  return String(tactic || '')
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

export function LiveGuardView({
  onBackHome,
  onOpenOnCall,
  onFinishWithResult,
}) {
  const [phase, setPhase] = useState('intro'); // intro | listening | finishing | denied
  const [maxRisk, setMaxRisk] = useState(0);
  const [recentLines, setRecentLines] = useState([]);
  const [tactics, setTactics] = useState([]);
  const [reconnecting, setReconnecting] = useState(false);
  const [analyzingChunk, setAnalyzingChunk] = useState(false);
  const [chunkNotice, setChunkNotice] = useState('');
  const [escalated, setEscalated] = useState(false);
  const [trustedMessage, setTrustedMessage] = useState(
    'I think someone is trying to scam me on a call right now. Please call me immediately.'
  );
  const [deniedReason, setDeniedReason] = useState('');

  const mountedRef = useRef(true);
  const recorderRef = useRef(null);
  const speechRecRef = useRef(null);
  const speechActiveRef = useRef(false);
  const autoStopTimerRef = useRef(null);
  const mockTimersRef = useRef([]);
  const inFlightRef = useRef(false);
  const queuedFileRef = useRef(null);
  const consecutiveFailuresRef = useRef(0);
  const hasEscalatedRef = useRef(false);
  const allTranscriptsRef = useRef([]);
  const stoppingRef = useRef(false);

  const clearAllTimers = useCallback(() => {
    if (autoStopTimerRef.current) {
      clearTimeout(autoStopTimerRef.current);
      autoStopTimerRef.current = null;
    }
    for (const id of mockTimersRef.current) {
      clearTimeout(id);
    }
    mockTimersRef.current = [];
  }, []);

  const teardownCapture = useCallback(() => {
    clearAllTimers();
    speechActiveRef.current = false;
    if (speechRecRef.current) {
      try {
        speechRecRef.current.stop();
      } catch {
        // Ignore speech recognition stop errors
      }
      speechRecRef.current = null;
    }
    if (recorderRef.current) {
      recorderRef.current.stop();
      recorderRef.current = null;
    }
    queuedFileRef.current = null;
  }, [clearAllTimers]);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      teardownCapture();
    };
  }, [teardownCapture]);

  const applyChunkResult = useCallback((res) => {
    if (!mountedRef.current || stoppingRef.current) return;

    const text = (res?.input_text || '').trim();
    if (!text) {
      setChunkNotice(
        res?.engine === 'rules_only'
          ? 'Live audio transcription is temporarily unavailable. Use the Yes/No call checklist if you need immediate help.'
          : 'Listening... no clear speech heard in the last 10 seconds.'
      );
      return;
    }

    setChunkNotice('');
    allTranscriptsRef.current = [...allTranscriptsRef.current, text];
    setRecentLines((prev) => [...prev, text].slice(-3));

    const score = Math.max(0, Math.min(100, Number(res?.risk_score) || 0));
    setMaxRisk((prev) => Math.max(prev, score));

    if (res?.trusted_contact_message && res?.verdict !== 'unclear') {
      setTrustedMessage(res.trusted_contact_message);
    }

    if (Array.isArray(res?.tactics) && res.tactics.length > 0) {
      setTactics((prev) => {
        const seen = new Set(prev.map((item) => item.tactic));
        const next = [...prev];
        for (const t of res.tactics) {
          if (t?.tactic && !seen.has(t.tactic)) {
            seen.add(t.tactic);
            next.push(t);
          }
        }
        return next;
      });
    }

    const shouldEscalate = score >= 70 || res?.verdict === 'scam_likely';
    if (shouldEscalate && !hasEscalatedRef.current) {
      hasEscalatedRef.current = true;
      setEscalated(true);
      if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
        try {
          navigator.vibrate([200, 100, 200]);
        } catch {
          // Ignore vibration errors
        }
      }
    }
  }, []);

  const startBrowserSpeechFallback = useCallback(() => {
    if (speechActiveRef.current || !mountedRef.current || stoppingRef.current) return false;
    const SpeechRec =
      typeof window !== 'undefined' &&
      (window.SpeechRecognition || window.webkitSpeechRecognition);
    if (!SpeechRec) return false;

    // Release MediaRecorder mic before starting SpeechRecognition
    if (recorderRef.current) {
      recorderRef.current.stop();
      recorderRef.current = null;
    }
    queuedFileRef.current = null;

    const recognition = new SpeechRec();
    recognition.continuous = true;
    recognition.interimResults = false;
    recognition.lang = 'en-IN';
    speechActiveRef.current = true;
    speechRecRef.current = recognition;

    recognition.onresult = async (event) => {
      if (!mountedRef.current || stoppingRef.current) return;
      let transcript = '';
      for (let i = event.resultIndex; i < event.results.length; i += 1) {
        if (event.results[i].isFinal) {
          transcript += ` ${event.results[i][0]?.transcript || ''}`;
        }
      }
      const cleaned = transcript.trim();
      if (!cleaned) return;

      try {
        if (mountedRef.current) setAnalyzingChunk(true);
        const textRes = await analyzeInput({ text: cleaned, context: 'on_call' });
        if (mountedRef.current) {
          setReconnecting(false);
          applyChunkResult(textRes);
        }
      } catch {
        // Keep listening even if one transcript chunk fails
      } finally {
        if (mountedRef.current) setAnalyzingChunk(false);
      }
    };

    recognition.onerror = (event) => {
      if (event?.error === 'not-allowed' || event?.error === 'service-not-allowed') {
        speechActiveRef.current = false;
        if (mountedRef.current) {
          setChunkNotice(
            'Browser speech recognition was blocked. Use the Yes/No call checklist if you need immediate help.'
          );
        }
      }
    };

    recognition.onend = () => {
      if (speechActiveRef.current && mountedRef.current && !stoppingRef.current) {
        try {
          recognition.start();
        } catch {
          // Ignore restart race errors
        }
      }
    };

    try {
      recognition.start();
      if (mountedRef.current) {
        setChunkNotice('Using browser speech recognition (live audio AI is unavailable).');
      }
      return true;
    } catch {
      speechActiveRef.current = false;
      speechRecRef.current = null;
      return false;
    }
  }, [applyChunkResult]);

  const processFile = useCallback(
    async (file) => {
      if (!mountedRef.current || stoppingRef.current) return;

      if (inFlightRef.current) {
        // Keep at most one queued chunk and drop older ones
        queuedFileRef.current = file;
        return;
      }

      inFlightRef.current = true;
      if (mountedRef.current) {
        setAnalyzingChunk(true);
      }
      let current = file;
      try {
        while (current && mountedRef.current && !stoppingRef.current) {
          try {
            const res = await analyzeInput({ file: current, context: 'on_call' });
            consecutiveFailuresRef.current = 0;
            if (mountedRef.current) {
              setReconnecting(false);
              if (res?.engine === 'rules_only' && !(res?.input_text || '').trim()) {
                if (startBrowserSpeechFallback()) {
                  return;
                }
              }
              applyChunkResult(res);
            }
          } catch (err) {
            consecutiveFailuresRef.current += 1;
            if (mountedRef.current) {
              if (consecutiveFailuresRef.current >= 2) {
                setReconnecting(true);
              }
              setChunkNotice(err?.message || 'Could not analyze the last audio piece. Retrying...');
            }
          }
          current = queuedFileRef.current;
          queuedFileRef.current = null;
        }
      } finally {
        inFlightRef.current = false;
        if (mountedRef.current) {
          setAnalyzingChunk(false);
        }
      }
    },
    [applyChunkResult, startBrowserSpeechFallback]
  );

  const handleStop = useCallback(async () => {
    if (stoppingRef.current) return;
    stoppingRef.current = true;
    teardownCapture();

    const combined = allTranscriptsRef.current.join(' ').trim();
    if (combined.length >= 20) {
      if (mountedRef.current) {
        setPhase('finishing');
      }
      try {
        const finalResult = await analyzeInput({
          text: combined,
          context: 'on_call',
          mockScenario: hasEscalatedRef.current
            ? 'scam_likely'
            : maxRisk >= 35
              ? 'suspicious'
              : 'unclear',
        });
        if (mountedRef.current) {
          onFinishWithResult(finalResult);
        }
      } catch {
        if (mountedRef.current) {
          onBackHome();
        }
      }
      return;
    }

    if (mountedRef.current) {
      onBackHome();
    }
  }, [maxRisk, onBackHome, onFinishWithResult, teardownCapture]);

  const handleStartListening = async () => {
    stoppingRef.current = false;
    hasEscalatedRef.current = false;
    consecutiveFailuresRef.current = 0;
    allTranscriptsRef.current = [];
    setMaxRisk(0);
    setRecentLines([]);
    setTactics([]);
    setReconnecting(false);
    setAnalyzingChunk(false);
    setChunkNotice('');
    setEscalated(false);

    if (USE_MOCK) {
      setPhase('listening');
      MOCK_CHUNKS.forEach((chunk, index) => {
        const id = setTimeout(() => {
          applyChunkResult(chunk);
        }, (index + 1) * MOCK_STEP_MS);
        mockTimersRef.current.push(id);
      });
      autoStopTimerRef.current = setTimeout(() => {
        handleStop();
      }, AUTO_STOP_MS);
      return;
    }

    if (!isLiveRecordingSupported()) {
      setDeniedReason(
        'Your browser does not support live microphone recording. You can still use the quick Yes/No call checklist.'
      );
      setPhase('denied');
      return;
    }

    try {
      const controller = await startLiveRecorder({
        onSegment: (file) => {
          processFile(file);
        },
        onError: () => {
          if (mountedRef.current) {
            setDeniedReason(
              'Microphone recording stopped unexpectedly. You can use the quick Yes/No call checklist instead.'
            );
            setPhase('denied');
          }
        },
      });

      if (!mountedRef.current) {
        controller.stop();
        return;
      }

      recorderRef.current = controller;
      setPhase('listening');
      autoStopTimerRef.current = setTimeout(() => {
        handleStop();
      }, AUTO_STOP_MS);
    } catch {
      if (mountedRef.current) {
        setDeniedReason(
          'Microphone access was denied or unavailable. You can still check the call using our quick Yes/No questions.'
        );
        setPhase('denied');
      }
    }
  };

  const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(trustedMessage)}`;
  const helpline = STATIC_HELP_CONTACTS.find((c) => c.type === 'call')?.value || '1930';

  if (phase === 'finishing') {
    return (
      <GlassCard
        as="section"
        variant="strong"
        className="state-wrapper"
        role="status"
        aria-live="polite"
      >
        <span className="step-label">Wrapping up</span>
        <h1 className="hero-heading" style={{ fontSize: 'clamp(32px, 5vw, 48px)' }}>
          Preparing your summary...
        </h1>
        <div className="progress-track" aria-hidden="true">
          <div className="progress-bar" />
        </div>
      </GlassCard>
    );
  }

  if (phase === 'denied') {
    return (
      <GlassCard as="section" variant="strong" className="live-guard-card" role="alert">
        <div className="live-guard-top">
          <PillButton variant="secondary" onClick={onBackHome}>
            <ChevronLeftIcon />
            <span>Back</span>
          </PillButton>
        </div>
        <h1 className="hero-heading" style={{ fontSize: 'clamp(30px, 5vw, 46px)' }}>
          Microphone unavailable
        </h1>
        <p className="hero-subtext" style={{ margin: 0 }}>
          {deniedReason}
        </p>
        <div className="live-guard-actions">
          <PillButton variant="primary" hasArrow onClick={onOpenOnCall}>
            <span>Use Yes/No call checklist</span>
            <ArrowRightIcon />
          </PillButton>
          <PillButton variant="secondary" onClick={onBackHome}>
            <ChevronLeftIcon />
            <span>Back to checker</span>
          </PillButton>
        </div>
      </GlassCard>
    );
  }

  if (phase === 'intro') {
    return (
      <GlassCard as="section" variant="strong" className="live-guard-card">
        <div className="live-guard-top">
          <PillButton variant="secondary" onClick={onBackHome}>
            <ChevronLeftIcon />
            <span>Back</span>
          </PillButton>
        </div>

        <h1 className="hero-heading" style={{ fontSize: 'clamp(32px, 5vw, 50px)' }}>
          Live call guard
        </h1>

        <p className="hero-subtext" style={{ margin: 0 }}>
          Put the call on speaker and keep this screen open. We listen in short pieces and warn you
          if it sounds like a scam. Audio pieces are sent for analysis and are not saved by thehro.
          Works best in a quiet place.
        </p>

        <div className="live-guard-actions">
          <PillButton variant="primary" hasArrow onClick={handleStartListening}>
            <MicIcon />
            <span>Start listening</span>
            <ArrowRightIcon />
          </PillButton>
          <PillButton variant="secondary" onClick={onOpenOnCall}>
            Use Yes/No checklist instead
          </PillButton>
        </div>

        {USE_MOCK ? (
          <p className="privacy-note">
            Demo mode active: simulates rising risk every 10 seconds without a microphone.
          </p>
        ) : null}
      </GlassCard>
    );
  }

  // Full-screen red alert when risk >= 70 or scam_likely
  if (escalated) {
    const alertScreen = (
      <section
        className="live-alert-screen"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="live-alert-title"
      >
        <div className="live-alert-inner">
          <div className="live-alert-badge">
            <ShieldAlertIcon />
            <span>High scam danger · Risk {maxRisk} / 100</span>
          </div>

          <h1 id="live-alert-title" className="live-alert-title">
            Hang up now. This sounds like a scam.
          </h1>

          <p className="live-alert-sub">
            Cut the call immediately. Do not share any OTP, PIN, or move money.
          </p>

          <div className="live-alert-actions">
            <PillButton as="a" variant="primary" href={`tel:${helpline}`}>
              <PhoneIcon />
              <span>Call {helpline}</span>
            </PillButton>

            <PillButton
              as="a"
              variant="secondary"
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
            >
              <span>Alert someone you trust</span>
              <ExternalLinkIcon />
            </PillButton>

            <PillButton variant="secondary" onClick={handleStop}>
              Stop listening
            </PillButton>
          </div>
        </div>
      </section>
    );

    return typeof document !== 'undefined'
      ? createPortal(alertScreen, document.body)
      : alertScreen;
  }

  const isSuspicious = maxRisk >= 35;
  const meterColor = isSuspicious ? 'var(--verdict-suspicious)' : 'var(--silver)';
  const statusText = isSuspicious
    ? 'This is getting suspicious.'
    : 'No clear signs yet. Keep listening.';

  return (
    <GlassCard as="section" variant="strong" className="live-guard-card" aria-live="polite">
      <div className="live-guard-top">
        <div className="live-listening-pill">
          <span className="live-mic-dot" aria-hidden="true" />
          <span>Listening</span>
        </div>
      </div>

      {/* Wide Risk Meter */}
      <div className="live-meter-wrap">
        <div className="live-meter-header">
          <span style={{ color: meterColor, fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: '0.45rem' }}>
            {isSuspicious ? <AlertTriangleIcon /> : null}
            <span>{statusText}</span>
          </span>
          <span className="live-meter-score">Max risk: {maxRisk} / 100</span>
        </div>
        <div
          className="live-meter-track"
          role="progressbar"
          aria-valuenow={maxRisk}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label="Maximum scam risk detected"
        >
          <div
            className="live-meter-fill"
            style={{ width: `${maxRisk}%`, backgroundColor: meterColor }}
          />
        </div>
      </div>

      {reconnecting ? (
        <p className="live-reconnecting" role="status">
          Reconnecting...
        </p>
      ) : null}

      {analyzingChunk ? (
        <p className="live-placeholder" role="status" style={{ margin: 0 }}>
          Analyzing latest audio piece...
        </p>
      ) : chunkNotice ? (
        <p className="live-placeholder" role="status" style={{ margin: 0 }}>
          {chunkNotice}
        </p>
      ) : null}

      {/* Last 3 transcript lines */}
      <div className="live-transcript-box">
        <h2 className="live-subhead">What we heard</h2>
        {recentLines.length > 0 ? (
          <ul className="live-transcript-list">
            {recentLines.map((line, idx) => (
              <li key={idx}>{line}</li>
            ))}
          </ul>
        ) : (
          <p className="live-placeholder">Listening for speech in 10-second pieces...</p>
        )}
      </div>

      {/* Unique tactics seen */}
      {tactics.length > 0 ? (
        <div className="live-tactics-box">
          <h2 className="live-subhead">Pressure tactics noticed</h2>
          <div className="tactics-grid tactics-grid--two">
            {tactics.map((t) => (
              <SpotlightCard key={t.tactic} className="tactic-spotlight-card">
                <Chip as="span" className="tactic-chip-static">
                  {formatTacticLabel(t.tactic)}
                </Chip>
                <span>{t.explanation}</span>
              </SpotlightCard>
            ))}
          </div>
        </div>
      ) : null}

      <div className="live-guard-actions">
        <PillButton variant="primary" onClick={handleStop}>
          Stop listening
        </PillButton>
      </div>
    </GlassCard>
  );
}
