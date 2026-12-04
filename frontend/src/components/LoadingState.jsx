/**
 * Reusable loading indicator for async views and sections.
 */
export function LoadingState({ message = 'Loading...' }) {
  return (
    <div className="state-card" role="status" aria-live="polite">
      <span className="spinner" aria-hidden="true" />
      <p className="state-message">{message}</p>
    </div>
  );
}
