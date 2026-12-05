/**
 * Interactive or static pill chip.
 */
export function Chip({
  as: Component = 'button',
  selected = false,
  className = '',
  children,
  ...rest
}) {
  const extraProps =
    Component === 'button' && !rest.type ? { type: 'button' } : {};

  return (
    <Component
      className={`ui-chip ${selected ? 'ui-chip--selected' : ''} ${className}`.trim()}
      {...extraProps}
      {...rest}
    >
      {children}
    </Component>
  );
}
