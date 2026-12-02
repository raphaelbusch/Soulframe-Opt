import React from 'react';
import {
  Legend,
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip
} from 'recharts';
import { VirtueSpread } from '../types/soulframe';
import { estimateEnvoyLife } from '../utils/calculator';
import { COPY, Language } from '../utils/i18n';

interface VirtueRadarChartProps {
  stats: VirtueSpread;
  lang: Language;
  isDark?: boolean;
}

export const VirtueRadarChart: React.FC<VirtueRadarChartProps> = ({
  stats,
  lang
}) => {
  const t = COPY[lang];
  const total = stats.courage + stats.spirit + stats.grace;
  const balancedVal = Math.max(10, Math.round((total / 3) * 10) / 10);

  const data = [
    {
      virtue: t.courage,
      current: stats.courage,
      balanced: balancedVal
    },
    {
      virtue: t.spirit,
      current: stats.spirit,
      balanced: balancedVal
    },
    {
      virtue: t.grace,
      current: stats.grace,
      balanced: balancedVal
    }
  ];

  const maxDomain = Math.max(25, stats.courage, stats.spirit, stats.grace, Math.ceil(balancedVal));
  const life = estimateEnvoyLife(stats);

  return (
    <div className="space-y-3">
      <div className="h-[235px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <RadarChart cx="50%" cy="52%" outerRadius="72%" data={data}>
            <PolarGrid stroke="var(--color-slate-500)" strokeOpacity={0.28} />
            <PolarAngleAxis
              dataKey="virtue"
              tick={{ fill: 'var(--color-slate-400)', fontSize: 12, fontWeight: 600 }}
            />
            <PolarRadiusAxis
              angle={90}
              domain={[0, maxDomain]}
              tick={{ fill: 'var(--color-slate-500)', fontSize: 10 }}
              axisLine={false}
            />
            <Radar
              name={t.allocator.idealBalanced}
              dataKey="balanced"
              stroke="var(--color-slate-500)"
              strokeWidth={1.75}
              strokeDasharray="4 4"
              fill="var(--color-slate-500)"
              fillOpacity={0.12}
            />
            <Radar
              name={t.allocator.currentBuild}
              dataKey="current"
              stroke="var(--color-accent)"
              strokeWidth={2.25}
              fill="var(--color-accent)"
              fillOpacity={0.32}
            />
            <Tooltip
              contentStyle={{
                backgroundColor: 'var(--color-surface)',
                borderColor: 'var(--color-slate-700)',
                borderRadius: '8px',
                fontSize: '12px',
                color: 'var(--color-slate-100)'
              }}
              itemStyle={{ fontVariantNumeric: 'tabular-nums' }}
            />
            <Legend
              wrapperStyle={{ fontSize: '11px', paddingTop: '4px' }}
            />
          </RadarChart>
        </ResponsiveContainer>
      </div>

      <div className="grid grid-cols-4 gap-2 pt-2 border-t border-slate-200 dark:border-slate-800 text-xs">
        <div>
          <div className="text-[#C94440] dark:text-[#E57370] font-medium">
            {t.courage}
          </div>
          <div className="font-mono-tabular font-semibold text-slate-900 dark:text-slate-100">
            {stats.courage}
          </div>
        </div>
        <div>
          <div className="text-[#218874] dark:text-[#4AD1B7] font-medium">
            {t.spirit}
          </div>
          <div className="font-mono-tabular font-semibold text-slate-900 dark:text-slate-100">
            {stats.spirit}
          </div>
        </div>
        <div>
          <div className="text-[#3172C9] dark:text-[#70ADFA] font-medium">
            {t.grace}
          </div>
          <div className="font-mono-tabular font-semibold text-slate-900 dark:text-slate-100">
            {stats.grace}
          </div>
        </div>
        <div className="text-right">
          <div className="text-slate-500 dark:text-slate-400">HP</div>
          <div className="font-mono-tabular font-semibold text-slate-900 dark:text-slate-100">
            {life}
          </div>
        </div>
      </div>
    </div>
  );
};
