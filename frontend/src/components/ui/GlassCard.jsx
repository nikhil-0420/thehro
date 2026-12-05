/**
 * Reusable glass container.
 * Variants: 'default' | 'strong' | 'light'
 */
export function GlassCard({
  as: Component = 'div',
  variant = 'default',
  className = '',
  children,
  ...rest
}) {
  const variantClass =
    variant === 'strong'
      ? 'ui-glass--strong'
      : variant === 'light'
        ? 'ui-glass--light light-surface'
        : 'ui-glass--default';

  return (
    <Component className={`ui-glass ${variantClass} ${className}`.trim()} {...rest}>
      {children}
    </Component>
  );
}
