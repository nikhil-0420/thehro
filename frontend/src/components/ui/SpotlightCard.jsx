import { useEffect, useRef } from 'react';
import { GlassCard } from './GlassCard.jsx';

/**
 * GlassCard with a cursor-following radial spotlight (desktop fine-pointer only).
 * Updates --mx / --my via ref + rAF without causing React re-renders.
 */
export function SpotlightCard({
  as = 'div',
  variant = 'default',
  className = '',
  children,
  ...rest
}) {
  const cardRef = useRef(null);
  const rafRef = useRef(0);
  const coordsRef = useRef({ x: 0, y: 0 });

  useEffect(() => {
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  const handlePointerMove = (event) => {
    if (event.pointerType && event.pointerType !== 'mouse') return;
    const el = cardRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    coordsRef.current = {
      x: event.clientX - rect.left,
      y: event.clientY - rect.top,
    };
    if (!rafRef.current) {
      rafRef.current = requestAnimationFrame(() => {
        rafRef.current = 0;
        if (!cardRef.current) return;
        cardRef.current.style.setProperty('--mx', `${coordsRef.current.x}px`);
        cardRef.current.style.setProperty('--my', `${coordsRef.current.y}px`);
      });
    }
  };

  return (
    <GlassCard
      as={as}
      variant={variant}
      ref={cardRef}
      onPointerMove={handlePointerMove}
      className={`ui-spotlight ${className}`.trim()}
      {...rest}
    >
      {children}
    </GlassCard>
  );
}
