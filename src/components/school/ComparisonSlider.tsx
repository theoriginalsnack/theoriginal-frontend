import { useState, type ReactNode } from 'react';

export interface ComparisonSliderProps {
  leftLabel: string;
  rightLabel: string;
  ariaLabel: string;
  leftContent: ReactNode;
  rightContent: ReactNode;
  aspect?: '16/9' | '4/3' | '4/5';
  tone?: 'cream' | 'navy';
  className?: string;
}

/**
 * Accessible before/after reveal slider used in Lesson 3 Step 4 (Skinny vs peeled)
 * and Lesson 5 (Mixed vs graded pack). Supports touch, mouse, and keyboard via <input type="range">.
 */
export default function ComparisonSlider({
  leftLabel,
  rightLabel,
  ariaLabel,
  leftContent,
  rightContent,
  aspect = '16/9',
  tone = 'navy',
  className = '',
}: ComparisonSliderProps) {
  const [pct, setPct] = useState<number>(50);

  return (
    <div className={`cs-compare cs-compare-${tone}${className ? ` ${className}` : ''}`}>
      <div className="cs-compare-stage" style={{ aspectRatio: aspect }}>
        <div
          className="cs-compare-layer cs-compare-right"
          style={{ clipPath: `inset(0 0 0 ${pct}%)` }}
        >
          {rightContent}
        </div>

        <div
          className="cs-compare-layer cs-compare-left"
          style={{ clipPath: `inset(0 ${100 - pct}% 0 0)` }}
        >
          {leftContent}
        </div>

        <input
          type="range"
          min={6}
          max={94}
          step={1}
          value={pct}
          aria-label={ariaLabel}
          className="cs-compare-input"
          onChange={(e) => setPct(Number(e.target.value))}
        />

        <div className="cs-compare-divider" style={{ left: `${pct}%` }} aria-hidden="true">
          <span className="cs-compare-handle">
            <span className="cs-compare-grip" />
            <span className="cs-compare-grip" />
          </span>
        </div>
      </div>

      <div className="cs-compare-captions" aria-hidden="true">
        <span className="cs-compare-cap">{leftLabel}</span>
        <span className="cs-compare-cap">{rightLabel}</span>
      </div>
    </div>
  );
}
