import { useState } from 'react';
import {
  ArrowRightIcon,
  ChevronLeftIcon,
  PhoneIcon,
  ShieldAlertIcon,
} from './Icons.jsx';

const CALL_QUESTIONS = [
  'Are they asking you to stay on the line?',
  'Asking for money, an OTP or to install an app?',
  'Claiming to be police, CBI or your bank?',
  'Told you to keep it secret?',
];

export function OnCallView({ onBackHome, onOpenHelp }) {
  const [stepIndex, setStepIndex] = useState(0);
  const [yesCount, setYesCount] = useState(0);

  const isDone = stepIndex >= CALL_QUESTIONS.length;
  const shouldHangUp = yesCount >= 2;

  const handleAnswer = (isYes) => {
    if (isYes) {
      setYesCount((prev) => prev + 1);
    }
    setStepIndex((prev) => prev + 1);
  };

  const handleRestart = () => {
    setStepIndex(0);
    setYesCount(0);
  };

  if (isDone) {
    return (
      <section className="glass-panel on-call-wrap" role="status" aria-live="polite">
        <div
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.5rem',
            color: shouldHangUp ? 'var(--verdict-scam)' : 'var(--verdict-suspicious)',
            fontWeight: 700,
          }}
        >
          <ShieldAlertIcon />
          <span>{shouldHangUp ? 'High scam danger' : 'Stay alert'}</span>
        </div>

        <h1 className="hero-heading" style={{ fontSize: 'clamp(34px, 6vw, 56px)' }}>
          {shouldHangUp ? 'Hang up now.' : 'End the call if you feel pressured.'}
        </h1>

        <p className="hero-subtext" style={{ margin: 0 }}>
          {shouldHangUp
            ? 'Real police, CBI, or banks never keep you on a call, demand secrecy, or ask for money or OTPs. Cut the call and talk to someone you trust.'
            : 'Never share an OTP, PIN, or install any app someone tells you to download on a call.'}
        </p>

        <div className="checker-submit-row">
          <a href="tel:1930" className="btn-primary">
            <PhoneIcon />
            <span>Call 1930 (Cyber Crime Helpline)</span>
          </a>
          <button type="button" className="btn-secondary" onClick={onBackHome}>
            <span>Check what they said</span>
            <ArrowRightIcon />
          </button>
          <button type="button" className="btn-secondary" onClick={onOpenHelp}>
            See all help numbers
          </button>
          <button type="button" className="btn-secondary" onClick={handleRestart}>
            Answer again
          </button>
        </div>
      </section>
    );
  }

  return (
    <section className="glass-panel on-call-wrap" aria-live="polite">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <button type="button" className="btn-secondary" onClick={onBackHome}>
          <ChevronLeftIcon />
          <span>Back</span>
        </button>
        <span className="step-label" style={{ margin: 0 }}>
          {String(stepIndex + 1).padStart(2, '0')} / {String(CALL_QUESTIONS.length).padStart(2, '0')}
        </span>
      </div>

      <h1 className="on-call-question">{CALL_QUESTIONS[stepIndex]}</h1>

      <div className="on-call-buttons">
        <button
          type="button"
          className="btn-primary btn-call-yes"
          onClick={() => handleAnswer(true)}
        >
          Yes
        </button>
        <button
          type="button"
          className="btn-secondary btn-call-no"
          onClick={() => handleAnswer(false)}
        >
          No
        </button>
      </div>

      <p className="privacy-note">No data is sent. This stays on your phone.</p>
    </section>
  );
}
