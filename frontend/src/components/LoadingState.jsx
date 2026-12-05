import { GlassCard } from './ui/index.js';

/**
 * Calm, reassuring loading view with a slim progress line.
 */
export function LoadingState({
  title = 'Hold on. Take a breath.',
  message = 'We are checking this carefully for common scam pressure tactics.',
}) {
  return (
    <GlassCard
      as="section"
      variant="strong"
      className="state-wrapper"
      role="status"
      aria-live="polite"
    >
      <span className="step-label">Checking</span>
      <h1 className="hero-heading" style={{ fontSize: 'clamp(32px, 5vw, 48px)' }}>
        {title}
      </h1>
      <p className="hero-subtext" style={{ margin: 0 }}>
        {message}
      </p>
      <div className="progress-track" aria-hidden="true">
        <div className="progress-bar" />
      </div>
      <p className="privacy-note">Nothing you share is stored.</p>
    </GlassCard>
  );
}
