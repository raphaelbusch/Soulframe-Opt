import React from 'react';
import { Moon, PlusCircle, Sparkles, Sun } from 'lucide-react';
import { COPY, Language } from '../utils/i18n';
import { ThemeId } from '../utils/theme';

interface WorkspaceToolbarProps {
  lang: Language;
  onLangChange: (lang: Language) => void;
  theme: ThemeId;
  onThemeChange: (theme: ThemeId) => void;
  counts: {
    weapons: number;
    armor: number;
    talismans: number;
    pacts: number;
    runes: number;
  };
  onOpenCustomModal: () => void;
}

const groupClass =
  'flex items-center p-0.5 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-raised';

const segmentClass = (active: boolean) =>
  `inline-flex items-center gap-1.5 px-2 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
    active
      ? 'bg-slate-900 text-white dark:bg-accent dark:text-slate-950'
      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
  }`;

export const WorkspaceToolbar: React.FC<WorkspaceToolbarProps> = ({
  lang,
  onLangChange,
  theme,
  onThemeChange,
  counts,
  onOpenCustomModal
}) => {
  const t = COPY[lang];

  const stats = [
    `${counts.weapons} ${t.exclusions.weapons.toLowerCase()}`,
    `${counts.armor} ${t.exclusions.armor.toLowerCase()}`,
    `${counts.talismans} ${t.exclusions.talismans.toLowerCase()}`,
    `${counts.pacts} ${t.compendium.tabPacts.toLowerCase()}`,
    `${counts.runes} ${t.compendium.tabRunes.toLowerCase()}`
  ];

  const themes: { id: ThemeId; label: string; icon: React.ReactNode }[] = [
    { id: 'soulframe', label: t.themeSoulframe, icon: <Sparkles className="w-3.5 h-3.5" /> },
    { id: 'dark', label: t.themeDark, icon: <Moon className="w-3.5 h-3.5" /> },
    { id: 'light', label: t.themeLight, icon: <Sun className="w-3.5 h-3.5" /> }
  ];

  return (
    <div className="border-b border-slate-200 dark:border-slate-800/70 bg-slate-100/70 dark:bg-inset/80">
      <div className="max-w-[1360px] mx-auto px-4 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-600 dark:text-slate-400">
          <span className="font-semibold text-slate-900 dark:text-slate-200">
            {t.patchLabel}
          </span>
          {stats.map((s) => (
            <React.Fragment key={s}>
              <span aria-hidden="true" className="text-slate-400 dark:text-slate-600">
                ·
              </span>
              <span className="font-mono-tabular">{s}</span>
            </React.Fragment>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onOpenCustomModal}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-raised text-slate-800 dark:text-slate-200 hover:border-slate-400 dark:hover:border-slate-600 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          >
            <PlusCircle className="w-3.5 h-3.5 text-accent-strong dark:text-accent" />
            <span>{t.manageItems}</span>
          </button>

          <div role="group" aria-label="Language" className={groupClass}>
            {(['en', 'pt'] as const).map((l) => (
              <button
                key={l}
                type="button"
                aria-pressed={lang === l}
                onClick={() => onLangChange(l)}
                className={segmentClass(lang === l)}
              >
                {l.toUpperCase()}
              </button>
            ))}
          </div>

          <div role="group" aria-label={t.themeLabel} className={groupClass}>
            {themes.map((th) => (
              <button
                key={th.id}
                type="button"
                aria-pressed={theme === th.id}
                title={th.label}
                onClick={() => onThemeChange(th.id)}
                className={segmentClass(theme === th.id)}
              >
                {th.icon}
                <span className="hidden md:inline">{th.label}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
