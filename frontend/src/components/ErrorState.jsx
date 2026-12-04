/**
 * Reusable error state with optional retry callback.
 */
export function ErrorState({
  title = 'Something went wrong',
  message = 'Unable to complete the request. Please try again.',
  onRetry,
}) {
  return (
    <div className="state-card state-card--error" role="alert">
      <h2 className="state-title">{title}</h2>
      <p className="state-message">{message}</p>
      {typeof onRetry === 'function' && (
        <button type="button" className="btn btn--secondary" onClick={onRetry}>
          Retry
        </button>
      )}
    </div>
  );
}
