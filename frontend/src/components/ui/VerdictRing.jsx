import { useEffect, useState } from 'react';

const VERDICT_COLORS = {
  scam_likely: '#FF5A5F',
  suspicious: '#F5B544',
  unclear: '#AAB0C4',
};

/**
 * Animated SVG ring gauge with smooth count-up number.
 */
export function VerdictRing({
  score = 0,
  verdict = 'unclear',
  size = 96,
  animate = true,
}) {
  const clamped = Math.max(0, Math.min(100, Number(score) || 0));
  const strokeHex = VERDICT_COLORS[verdict] || VERDICT_COLORS.unclear;
  const radius = 40;
  const circumference = 2 * Math.PI * radius;
  const targetOffset = circumference - (clamped / 100) * circumference;

  const prefersReduced =
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

  const shouldAnimate = animate && !prefersReduced;

  const [ringOffset, setRingOffset] = useState(
    shouldAnimate ? circumference : targetOffset
  );
  const [displayScore, setDisplayScore] = useState(shouldAnimate ? 0 : clamped);

  useEffect(() => {
    if (!shouldAnimate) {
      return;
    }

    let frameId = 0;
    const duration = 650;
    const start = performance.now();

    const tick = (now) => {
      const progress = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplayScore(Math.round(eased * clamped));
      if (progress < 1) {
        frameId = requestAnimationFrame(tick);
      }
    };

    const ringFrame = requestAnimationFrame(() => {
      setRingOffset(targetOffset);
    });
    frameId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(ringFrame);
      cancelAnimationFrame(frameId);
    };
  }, [shouldAnimate, clamped, targetOffset]);

  return (
    <div
      className="ui-ring"
      style={{ width: size, height: size }}
      aria-label={`Risk score ${clamped} out of 100`}
    >
      <svg className="ui-ring__svg" viewBox="0 0 96 96" aria-hidden="true">
        <circle className="ui-ring__track" cx="48" cy="48" r={radius} />
        <circle
          className="ui-ring__progress"
          cx="48"
          cy="48"
          r={radius}
          stroke={strokeHex}
          strokeDasharray={circumference}
          strokeDashoffset={ringOffset}
        />
      </svg>
      <div className="ui-ring__number">
        <span>{displayScore}</span>
        <span className="ui-ring__sub">/ 100</span>
      </div>
    </div>
  );
}
