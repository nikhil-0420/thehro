/**
 * Consistent section heading with optional step label.
 */
export function SectionHeading({
  as: Component = 'h2',
  id,
  label,
  title,
  className = '',
}) {
  return (
    <div className={`ui-section-heading ${className}`.trim()}>
      {label ? <span className="step-label">{label}</span> : null}
      <Component id={id} className="ui-section-heading__title">
        {title}
      </Component>
    </div>
  );
}
