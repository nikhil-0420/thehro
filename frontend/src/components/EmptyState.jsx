/**
 * Reusable empty state for lists, tables, or search results.
 */
export function EmptyState({
  title = 'Nothing here yet',
  description = 'Items will appear here once available.',
  action = null,
}) {
  return (
    <div className="state-card state-card--empty">
      <h2 className="state-title">{title}</h2>
      <p className="state-message">{description}</p>
      {action ? <div className="state-action">{action}</div> : null}
    </div>
  );
}
