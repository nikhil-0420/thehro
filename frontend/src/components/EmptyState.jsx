import { GlassCard } from './ui/index.js';

/**
 * Reusable glass empty state.
 */
export function EmptyState({
  title = 'Nothing here yet',
  description = 'Paste a message or upload a file to check it.',
  action = null,
}) {
  return (
    <GlassCard className="state-wrapper">
      <h2 className="ui-step-card__title">{title}</h2>
      <p className="ui-step-card__body">{description}</p>
      {action ? <div>{action}</div> : null}
    </GlassCard>
  );
}
