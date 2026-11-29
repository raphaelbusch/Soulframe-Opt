import React from 'react';
import { Clock, Flame, Shield, Timer } from 'lucide-react';
import { PACTS } from '../data/pactsAndRunes';
import { Pact, VirtueSpread } from '../types/soulframe';
import { COPY, Language } from '../utils/i18n';

interface PactSkillsPanelProps {
  lang: Language;
  selectedPact: Pact;
  onSelectPactId: (id: string) => void;
  virtues: VirtueSpread;
  armorPhysical: number;
}

const VIRTUE_COLOR_MAP: Record<string, string> = {
  courage: 'text-[#C94440] dark:text-[#E57370]',
  spirit: 'text-[#218874] dark:text-[#4AD1B7]',
  grace: 'text-[#3172C9] dark:text-[#70ADFA]',
  neutral: 'text-slate-500 dark:text-slate-400'
};

export const PactSkillsPanel: React.FC<PactSkillsPanelProps> = ({
  lang,
  selectedPact,
  onSelectPactId,
  virtues,
  armorPhysical
}) => {
  const t = COPY[lang];

  return (
    <div className="bg-white dark:bg-[#111720] border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-lg font-display font-semibold text-slate-900 dark:text-slate-100">
              {selectedPact.name}
            </h2>
            {selectedPact.patch && (
              <span className="text-xs font-semibold text-[#9A7026] dark:text-[#C89B4B]">
                {selectedPact.patch}
                {selectedPact.event ? ` · ${selectedPact.event}` : ''}
              </span>
            )}
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            {lang === 'pt' ? selectedPact.titlePt : selectedPact.titleEn} ·{' '}
            {t.allocator.pactSkillsSubtitle}
          </p>
        </div>

        {/* Interactive Pact Selector Segmented Row */}
        <div
          role="group"
          aria-label={t.allocator.selectPact}
          className="flex flex-wrap items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-[#0B0F14] border border-slate-200 dark:border-slate-800"
        >
          {PACTS.map((p) => {
            const active = p.id === selectedPact.id;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => onSelectPactId(p.id)}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-white dark:bg-[#1C2432] text-slate-950 dark:text-[#E2BA6C] shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                {p.name}
              </button>
            );
          })}
        </div>
      </div>

      {/* 3 Arcanic Skills Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {selectedPact.arcanics.map((skill) => {
          const computed = skill.computeStats({
            virtues,
            armorPhysical,
            lang
          });
          const virtueColor =
            VIRTUE_COLOR_MAP[skill.virtue] || VIRTUE_COLOR_MAP.neutral;

          return (
            <div
              key={skill.name}
              className="p-4 rounded-lg bg-slate-50 dark:bg-[#0E131B] border border-slate-200/80 dark:border-slate-800/80 flex flex-col justify-between gap-3"
            >
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-display font-semibold text-sm text-slate-900 dark:text-slate-100">
                    {skill.name}
                  </h3>
                  <span className={`text-[11px] font-semibold capitalize ${virtueColor}`}>
                    {skill.virtue}
                  </span>
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400">
                  {lang === 'pt' ? skill.typePt : skill.typeEn}
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed pt-1">
                  {lang === 'pt' ? skill.descriptionPt : skill.descriptionEn}
                </p>
              </div>

              <div className="pt-3 border-t border-slate-200/70 dark:border-slate-800/70 space-y-2 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-slate-500 dark:text-slate-400">
                    <Flame className="w-3.5 h-3.5 text-[#C89B4B]" />
                    <span>
                      {lang === 'pt'
                        ? computed.damageLabelPt
                        : computed.damageLabelEn}
                    </span>
                  </span>
                  <span className="font-mono-tabular font-bold text-slate-900 dark:text-slate-100">
                    {computed.damageValue}
                  </span>
                </div>

                {computed.buffValue && (
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-slate-500 dark:text-slate-400">
                      <Shield className="w-3.5 h-3.5 text-emerald-500" />
                      <span>
                        {lang === 'pt'
                          ? computed.buffLabelPt
                          : computed.buffLabelEn}
                      </span>
                    </span>
                    <span className="font-mono-tabular font-semibold text-emerald-600 dark:text-emerald-400">
                      {computed.buffValue}
                    </span>
                  </div>
                )}

                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-slate-500 dark:text-slate-400">
                    <Timer className="w-3.5 h-3.5 text-[#4A8FE7]" />
                    <span>{t.allocator.duration}</span>
                  </span>
                  <span className="font-mono-tabular font-medium text-slate-800 dark:text-slate-200">
                    {computed.durationValue}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-slate-500 dark:text-slate-400">
                    <Clock className="w-3.5 h-3.5 text-slate-400" />
                    <span>{t.allocator.cooldown}</span>
                  </span>
                  <span className="font-mono-tabular text-slate-700 dark:text-slate-300">
                    {computed.cooldownEffective !== computed.cooldownBase
                      ? `${computed.cooldownEffective}s (base ${computed.cooldownBase}s)`
                      : `${computed.cooldownBase}s`}
                  </span>
                </div>

                <div className="pt-1 text-[11px] font-mono-tabular text-slate-500 dark:text-slate-500 truncate" title={computed.formulaText}>
                  {computed.formulaText}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Pact Passives & Notes */}
      <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-slate-600 dark:text-slate-400">
        <div className="space-y-1">
          <span className="font-semibold text-slate-800 dark:text-slate-200 mr-2">
            {t.allocator.passives}:
          </span>
          {selectedPact.passives.map((pas, i) => (
            <span key={pas.name}>
              {i > 0 && ' · '}
              <strong className="text-slate-800 dark:text-slate-200">
                {pas.name}
              </strong>{' '}
              ({lang === 'pt' ? pas.effectPt : pas.effectEn})
            </span>
          ))}
        </div>
      </div>
    </div>
  );
};
