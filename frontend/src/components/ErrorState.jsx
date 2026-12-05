import { AlertTriangleIcon, ArrowRightIcon } from './Icons.jsx';
import { GlassCard, PillButton } from './ui/index.js';

const ERROR_COPY = {
  BAD_REQUEST: {
    title: 'We need a little more to check',
    fallback: 'Please paste a message or choose a screenshot or voice note first.',
  },
  FILE_TOO_LARGE: {
    title: 'That file is too large',
    fallback: 'Please choose a screenshot or recording under 8 MB.',
  },
  UNSUPPORTED_TYPE: {
    title: 'We cannot read that file type',
    fallback: 'Please upload a PNG, JPEG, or WebP image, or an MP3, WAV, M4A, WebM, or OGG audio clip.',
  },
  RATE_LIMITED: {
    title: 'Too many checks right now',
    fallback: 'Please wait a minute and try again. If you are on a call right now, hang up and call 1930.',
  },
  NETWORK_ERROR: {
    title: 'Could not reach thehro',
    fallback: 'Please check your internet connection and try again.',
  },
  INTERNAL: {
    title: 'Something went wrong on our side',
    fallback: 'Please try again in a moment. If you feel pressured on a call, hang up and call 1930.',
  },
};

/**
 * Plain-language error state for every contract error code.
 */
export function ErrorState({ code = 'INTERNAL', message, onRetry, onBack }) {
  const copy = ERROR_COPY[code] || ERROR_COPY.INTERNAL;

  return (
    <GlassCard as="section" variant="strong" className="state-wrapper" role="alert">
      <div
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '0.5rem',
          color: 'var(--verdict-suspicious)',
          fontWeight: 600,
        }}
      >
        <AlertTriangleIcon />
        <span>Unable to check</span>
      </div>

      <h1 className="hero-heading" style={{ fontSize: 'clamp(28px, 5vw, 44px)' }}>
        {copy.title}
      </h1>

      <p className="hero-subtext" style={{ margin: 0 }}>
        {message || copy.fallback}
      </p>

      <div className="hero-actions" style={{ justifyContent: 'center', marginTop: '0.5rem' }}>
        {typeof onRetry === 'function' && (
          <PillButton variant="primary" hasArrow onClick={onRetry}>
            <span>Try again</span>
            <ArrowRightIcon />
          </PillButton>
        )}
        {typeof onBack === 'function' && (
          <PillButton variant="secondary" onClick={onBack}>
            Back to checker
          </PillButton>
        )}
      </div>
    </GlassCard>
  );
}
