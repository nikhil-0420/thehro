import { useEffect, useRef, useState } from 'react';

/**
 * Fade + 12px rise on scroll into view using IntersectionObserver, staggered by index.
 */
export function Reveal({ index = 0, delayMs = 80, className = '', children }) {
  const ref = useRef(null);
  const prefersReduced =
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

  const [visible, setVisible] = useState(prefersReduced);

  useEffect(() => {
    if (prefersReduced || visible) return;
    const node = ref.current;
    if (!node || typeof IntersectionObserver === 'undefined') {
      const id = requestAnimationFrame(() => setVisible(true));
      return () => cancelAnimationFrame(id);
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setVisible(true);
            observer.disconnect();
            break;
          }
        }
      },
      { threshold: 0.08, rootMargin: '0px 0px -24px 0px' }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [prefersReduced, visible]);

  return (
    <div
      ref={ref}
      className={`ui-reveal ${visible ? 'ui-reveal--visible' : ''} ${className}`.trim()}
      style={prefersReduced ? undefined : { transitionDelay: `${index * delayMs}ms` }}
    >
      {children}
    </div>
  );
}
