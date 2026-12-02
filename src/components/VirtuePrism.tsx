import React from 'react';
import { VirtueSpread } from '../types/soulframe';
import { estimateEnvoyLife } from '../utils/calculator';
import { COPY, Language } from '../utils/i18n';

interface VirtuePrismProps {
  stats: VirtueSpread;
  lang: Language;
  compact?: boolean;
}

export const VirtuePrism: React.FC<VirtuePrismProps> = ({
  stats,
  lang,
  compact = false
}) => {
  const t = COPY[lang];
  const total = Math.max(1, stats.courage + stats.spirit + stats.grace);
  const maxVal = Math.max(10, stats.courage, stats.spirit, stats.grace);

  // Triangle vertices around center (70, 72)
  const cx = 70;
  const cy = 74;
  const maxR = 46;

  // Courage = Top (-90 deg), Spirit = Bottom Left (150 deg), Grace = Bottom Right (30 deg)
  const getPoint = (angleDeg: number, ratio: number) => {
    const rad = (angleDeg * Math.PI) / 180;
    const r = maxR * Math.max(0.14, Math.min(1, ratio));
    return `${(cx + Math.cos(rad) * r).toFixed(1)},${(cy + Math.sin(rad) * r).toFixed(1)}`;
  };

  const outerC = getPoint(-90, 1);
  const outerS = getPoint(150, 1);
  const outerG = getPoint(30, 1);

  const valC = getPoint(-90, stats.courage / maxVal);
  const valS = getPoint(150, stats.spirit / maxVal);
  const valG = getPoint(30, stats.grace / maxVal);

  const estimatedLife = estimateEnvoyLife(stats);

  return (
    <div className={`flex ${compact ? 'items-center gap-4' : 'items-center gap-5'}`}>
      <svg
        width={compact ? 116 : 136}
        height={compact ? 116 : 136}
        viewBox="0 0 140 140"
        aria-label={t.virtuePrism}
        className="shrink-0"
      >
        <polygon
          points={`${outerC} ${outerS} ${outerG}`}
          fill="none"
          stroke="currentColor"
          strokeOpacity="0.18"
          strokeWidth="1.25"
        />
        <line
          x1={cx}
          y1={cy}
          x2={outerC.split(',')[0]}
          y2={outerC.split(',')[1]}
          stroke="currentColor"
          strokeOpacity="0.14"
          strokeWidth="1"
        />
        <line
          x1={cx}
          y1={cy}
          x2={outerS.split(',')[0]}
          y2={outerS.split(',')[1]}
          stroke="currentColor"
          strokeOpacity="0.14"
          strokeWidth="1"
        />
        <line
          x1={cx}
          y1={cy}
          x2={outerG.split(',')[0]}
          y2={outerG.split(',')[1]}
          stroke="currentColor"
          strokeOpacity="0.14"
          strokeWidth="1"
        />
        <polygon
          points={`${valC} ${valS} ${valG}`}
          fill="var(--color-accent)"
          fillOpacity="0.24"
          stroke="var(--color-accent)"
          strokeWidth="2"
          strokeLinejoin="round"
        />
        <circle cx={valC.split(',')[0]} cy={valC.split(',')[1]} r="3.5" fill="#D9534F" />
        <circle cx={valS.split(',')[0]} cy={valS.split(',')[1]} r="3.5" fill="#2CA58D" />
        <circle cx={valG.split(',')[0]} cy={valG.split(',')[1]} r="3.5" fill="#4A8FE7" />
        <text
          x="70"
          y="16"
          textAnchor="middle"
          fontSize="10"
          fontWeight="600"
          fill="#D9534F"
        >
          C {stats.courage}
        </text>
        <text
          x="16"
          y="128"
          textAnchor="start"
          fontSize="10"
          fontWeight="600"
          fill="#2CA58D"
        >
          S {stats.spirit}
        </text>
        <text
          x="124"
          y="128"
          textAnchor="end"
          fontSize="10"
          fontWeight="600"
          fill="#4A8FE7"
        >
          G {stats.grace}
        </text>
      </svg>

      <div className="flex-1 min-w-0 space-y-2 text-xs">
        <div className="flex items-center justify-between gap-3">
          <span className="font-medium text-[#C94440] dark:text-[#E57370]">
            {t.courage}
          </span>
          <span className="font-mono-tabular font-semibold text-slate-900 dark:text-slate-100">
            {stats.courage} ({Math.round((stats.courage / total) * 100)}%)
          </span>
        </div>
        <div className="flex items-center justify-between gap-3">
          <span className="font-medium text-[#218874] dark:text-[#4AD1B7]">
            {t.spirit}
          </span>
          <span className="font-mono-tabular font-semibold text-slate-900 dark:text-slate-100">
            {stats.spirit} ({Math.round((stats.spirit / total) * 100)}%)
          </span>
        </div>
        <div className="flex items-center justify-between gap-3">
          <span className="font-medium text-[#3172C9] dark:text-[#70ADFA]">
            {t.grace}
          </span>
          <span className="font-mono-tabular font-semibold text-slate-900 dark:text-slate-100">
            {stats.grace} ({Math.round((stats.grace / total) * 100)}%)
          </span>
        </div>
        <div className="pt-2 border-t border-slate-200 dark:border-slate-800 space-y-1.5">
          <div className="flex items-center justify-between gap-3">
            <span className="text-slate-500 dark:text-slate-400">
              {t.maxer.totalPointsSum}
            </span>
            <span className="font-mono-tabular font-semibold text-accent-strong dark:text-accent">
              {stats.courage + stats.spirit + stats.grace} pts
            </span>
          </div>
          <div className="flex items-center justify-between gap-3">
            <span className="text-slate-500 dark:text-slate-400">{t.estimatedLife}</span>
            <span className="font-mono-tabular font-semibold text-slate-900 dark:text-slate-100">
              {estimatedLife} HP
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
