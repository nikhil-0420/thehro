/**
 * Reusable glass empty state.
 */
export function EmptyState({
  title = 'Nothing here yet',
  description = 'Paste a message or upload a file to check it.',
  action = null,
}) {
  return (
    <div className="glass-panel state-wrapper">
      <h2 className="how-card__title">{title}</h2>
      <p className="how-card__body">{description}</p>
      {action ? <div>{action}</div> : null}
    </div>
  );
}
