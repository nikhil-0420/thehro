/**
 * Pill-shaped button or anchor.
 * Variants: 'primary' (white, 56px) | 'secondary' (glass, 48px+) | 'black' (dark, 48px+)
 */
export function PillButton({
  as: Component = 'button',
  variant = 'primary',
  hasArrow = false,
  className = '',
  children,
  ...rest
}) {
  const variantClass =
    variant === 'secondary'
      ? 'ui-pill--secondary'
      : variant === 'black'
        ? 'ui-pill--black'
        : 'ui-pill--primary';

  const arrowClass = hasArrow ? 'ui-pill--arrow' : '';
  const extraProps =
    Component === 'button' && !rest.type ? { type: 'button' } : {};

  return (
    <Component
      className={`ui-pill ${variantClass} ${arrowClass} ${className}`.trim()}
      {...extraProps}
      {...rest}
    >
      {children}
    </Component>
  );
}
