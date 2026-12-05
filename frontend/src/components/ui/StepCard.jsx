import { SpotlightCard } from './SpotlightCard.jsx';

/**
 * Step card with a numbered label that brightens on hover.
 */
export function StepCard({ number, title, description, className = '' }) {
  return (
    <SpotlightCard className={`ui-step-card ${className}`.trim()}>
      <span className="ui-step-card__num">{number}</span>
      <h3 className="ui-step-card__title">{title}</h3>
      <p className="ui-step-card__body">{description}</p>
    </SpotlightCard>
  );
}
