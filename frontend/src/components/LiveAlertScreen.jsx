import { createPortal } from 'react-dom';
import { ExternalLinkIcon, PhoneIcon, ShieldAlertIcon } from './Icons.jsx';
import { PillButton } from './ui/index.js';

/**
 * Full-screen emergency red alert rendered via portal on document.body when live risk >= 70.
 */
export function LiveAlertScreen({ maxRisk, helpline, whatsappUrl, onStop }) {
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

          <PillButton variant="secondary" onClick={onStop}>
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
