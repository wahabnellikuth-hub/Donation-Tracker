import React from 'react';
import { ProgressBarStyle } from '../../types/tracker';

interface ProgressBarProps {
  percentage: number;
  styleType: ProgressBarStyle;
  heightClass?: string;
  completed?: boolean;
}

export const ProgressBar: React.FC<ProgressBarProps> = ({
  percentage,
  styleType,
  heightClass = 'h-3.5',
  completed = false,
}) => {
  const clamped = Math.min(100, Math.max(0, percentage));

  if (completed) {
    return (
      <div className={`w-full ${heightClass} bg-white/25 rounded-full overflow-hidden`}>
        <div
          className="h-full bg-gradient-to-r from-amber-300 via-yellow-200 to-emerald-200 rounded-full transition-all duration-500 shadow-xs"
          style={{ width: '100%' }}
        />
      </div>
    );
  }

  if (styleType === 'minimal') {
    return (
      <div className="w-full h-1.5 bg-stone-200/80 rounded-none overflow-hidden">
        <div
          className="h-full bg-emerald-600 transition-all duration-500"
          style={{ width: `${clamped}%` }}
        />
      </div>
    );
  }

  if (styleType === 'striped') {
    return (
      <div className={`w-full ${heightClass} bg-emerald-950/10 rounded-full overflow-hidden`}>
        <div
          className="h-full bg-emerald-600 progress-striped rounded-full transition-all duration-500"
          style={{ width: `${clamped}%` }}
        />
      </div>
    );
  }

  if (styleType === 'rounded') {
    return (
      <div className={`w-full ${heightClass} bg-stone-200/80 rounded-full p-0.5 overflow-hidden`}>
        <div
          className="h-full bg-emerald-600 rounded-full transition-all duration-500"
          style={{ width: `${clamped}%` }}
        />
      </div>
    );
  }

  // gradient (default)
  return (
    <div className={`w-full ${heightClass} bg-emerald-950/10 rounded-full overflow-hidden`}>
      <div
        className="h-full bg-gradient-to-r from-emerald-600 via-teal-500 to-emerald-400 rounded-full transition-all duration-500"
        style={{ width: `${clamped}%` }}
      />
    </div>
  );
};
