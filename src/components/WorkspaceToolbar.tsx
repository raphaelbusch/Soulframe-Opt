import React from 'react';
import { Moon, PlusCircle, Sun } from 'lucide-react';
import { COPY, Language } from '../utils/i18n';

interface WorkspaceToolbarProps {
  lang: Language;
  onLangChange: (lang: Language) => void;
  isDark: boolean;
  onToggleTheme: () => void;
  counts: {
    weapons: number;
    armor: number;
    talismans: number;
    pacts: number;
    runes: number;
  };
  onOpenCustomModal: () => void;
}

export const WorkspaceToolbar: React.FC<WorkspaceToolbarProps> = ({
  lang,
  onLangChange,
  isDark,
  onToggleTheme,
  counts,
  onOpenCustomModal
}) => {
  const t = COPY[lang];

  return (
    <div className="border-b border-slate-200 dark:border-slate-800/70 bg-slate-100/70 dark:bg-[#10161E]">
      <div className="max-w-[1360px] mx-auto px-4 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600 dark:text-slate-400">
          <span className="font-semibold text-slate-900 dark:text-slate-200">
            {t.patchLabel}
          </span>
          <span aria-hidden="true">·</span>
          <span className="font-mono-tabular">
            {counts.weapons} {t.exclusions.weapons.toLowerCase()}
          </span>
          <span aria-hidden="true">·</span>
          <span className="font-mono-tabular">
            {counts.armor} {t.exclusions.armor.toLowerCase()}
          </span>
          <span aria-hidden="true">·</span>
          <span className="font-mono-tabular">
            {counts.talismans} {t.exclusions.talismans.toLowerCase()}
          </span>
          <span aria-hidden="true">·</span>
          <span className="font-mono-tabular">
            {counts.pacts} {t.compendium.tabPacts.toLowerCase()}
          </span>
          <span aria-hidden="true">·</span>
          <span className="font-mono-tabular">
            {counts.runes} {t.compendium.tabRunes.toLowerCase()}
          </span>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={onOpenCustomModal}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#151D28] text-slate-800 dark:text-slate-200 hover:border-slate-400 dark:hover:border-slate-600 transition-colors whitespace-nowrap shrink-0"
          >
            <PlusCircle className="w-3.5 h-3.5 text-[#9A7026] dark:text-[#C89B4B]" />
            <span>{t.manageItems}</span>
          </button>

          <div
            role="group"
            aria-label="Language"
            className="flex items-center p-0.5 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#151D28]"
          >
            <button
              type="button"
              onClick={() => onLangChange('en')}
              className={`px-2 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
                lang === 'en'
                  ? 'bg-slate-900 text-white dark:bg-[#C89B4B] dark:text-slate-950'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              EN
            </button>
            <button
              type="button"
              onClick={() => onLangChange('pt')}
              className={`px-2 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
                lang === 'pt'
                  ? 'bg-slate-900 text-white dark:bg-[#C89B4B] dark:text-slate-950'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              PT
            </button>
          </div>

          <button
            type="button"
            onClick={onToggleTheme}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#151D28] text-slate-700 dark:text-slate-300 hover:border-slate-400 dark:hover:border-slate-600 transition-colors whitespace-nowrap shrink-0"
            aria-label={isDark ? t.themeLight : t.themeDark}
          >
            {isDark ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
            <span>{isDark ? t.themeLight : t.themeDark}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
