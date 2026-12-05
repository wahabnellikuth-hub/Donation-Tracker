import React, { useEffect, useRef, useState } from 'react';
import { Language, NumberFormatMode } from '../../types/tracker';
import { formatCurrency } from '../../utils/formatters';

interface AnimatedAmountProps {
  value: number;
  formatMode: NumberFormatMode;
  lang: Language;
  className?: string;
}

export const AnimatedAmount: React.FC<AnimatedAmountProps> = ({
  value,
  formatMode,
  lang,
  className = '',
}) => {
  const [displayValue, setDisplayValue] = useState<number>(value);
  const [isRolling, setIsRolling] = useState<boolean>(false);
  const [recentDelta, setRecentDelta] = useState<number | null>(null);

  const prevValueRef = useRef<number>(value);
  const currentDisplayRef = useRef<number>(value);

  useEffect(() => {
    currentDisplayRef.current = displayValue;
  }, [displayValue]);

  useEffect(() => {
    const prevTarget = prevValueRef.current;
    if (value === prevTarget) return;

    const startValue = currentDisplayRef.current;
    const diff = value - prevTarget;
    prevValueRef.current = value;

    let deltaTimer: number | undefined;
    if (diff > 0) {
      setRecentDelta(diff);
      deltaTimer = window.setTimeout(() => setRecentDelta(null), 4000);
    }

    setIsRolling(true);
    const duration = 900;
    const startTime = performance.now();
    let rafId = 0;

    const step = () => {
      const elapsed = Math.max(0, performance.now() - startTime);
      const progress = Math.max(0, Math.min(1, elapsed / duration));
      const eased = 1 - Math.pow(1 - progress, 3);
      const nextVal = Math.round(startValue + (value - startValue) * eased);
      setDisplayValue(nextVal);

      if (progress < 1) {
        rafId = window.requestAnimationFrame(step);
      } else {
        setDisplayValue(value);
        setIsRolling(false);
      }
    };

    rafId = window.requestAnimationFrame(step);

    return () => {
      window.cancelAnimationFrame(rafId);
      if (deltaTimer) window.clearTimeout(deltaTimer);
    };
  }, [value]);

  return (
    <div className="inline-flex flex-wrap items-center justify-center gap-2.5">
      <span
        data-testid="collected-amount-spotlight"
        className={`tabular-nums transition-transform duration-300 ${
          isRolling ? 'scale-105 text-emerald-600' : ''
        } ${className}`}
      >
        {formatCurrency(displayValue, formatMode, lang)}
      </span>
      {recentDelta !== null && recentDelta > 0 && (
        <span
          data-testid="collected-delta-badge"
          className="inline-flex items-center px-2.5 py-1 rounded-full text-xs sm:text-sm font-extrabold bg-amber-300 text-stone-950 shadow-xs animate-bounce"
        >
          +{formatCurrency(recentDelta, formatMode, lang)}
        </span>
      )}
    </div>
  );
};
