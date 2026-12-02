import React from 'react';
import { Download } from 'lucide-react';
import { COPY, Language } from '../utils/i18n';

export type ActiveTab = 'allocator' | 'maxer' | 'compendium' | 'exclusions';

interface TopBarProps {
  activeTab: ActiveTab;
  onTabChange: (tab: ActiveTab) => void;
  lang: Language;
  onOpenExportModal: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  activeTab,
  onTabChange,
  lang,
  onOpenExportModal
}) => {
  const t = COPY[lang];

  const navItems: { id: ActiveTab; label: string }[] = [
    { id: 'allocator', label: t.nav.allocator },
    { id: 'maxer', label: t.nav.maxer },
    { id: 'compendium', label: t.nav.compendium },
    { id: 'exclusions', label: t.nav.exclusions }
  ];

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 dark:border-slate-800/90 soulframe:border-transparent bg-white/95 dark:bg-app/95 backdrop-blur-sm">
      <div className="max-w-[1360px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
        <button
          type="button"
          onClick={() => onTabChange('allocator')}
          className="text-lg font-display font-bold tracking-tight text-slate-900 dark:text-slate-100 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent rounded"
        >
          <span className="inline-flex items-center gap-2">
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              className="w-5 h-5 text-accent-strong dark:text-accent"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinejoin="round"
            >
              {/* Virtue prism sigil: three virtues around a core */}
              <path d="M12 2.5 21 18.5H3Z" />
              <path d="M12 9.5 15.8 16H8.2Z" opacity="0.7" />
              <circle cx="12" cy="13.8" r="1" fill="currentColor" stroke="none" />
            </svg>
            {t.brand}
          </span>
        </button>

        <nav className="flex items-center gap-5 sm:gap-7 overflow-x-auto no-scrollbar">
          {navItems.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onTabChange(item.id)}
                className={`relative py-5 text-sm font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
                  isActive
                    ? 'text-slate-950 dark:text-accent-soft'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                {item.label}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 bottom-0 h-0.5 bg-accent-strong dark:bg-accent"
                  />
                )}
              </button>
            );
          })}
        </nav>

        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onOpenExportModal}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold rounded-lg bg-accent-strong hover:bg-accent-strong-hover dark:bg-accent dark:hover:bg-accent-hover text-white dark:text-slate-950 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          >
            <Download className="w-4 h-4" />
            <span className="hidden sm:inline">{t.exportBuild}</span>
          </button>
        </div>
      </div>
      <div aria-hidden="true" className="gilded-rule hidden soulframe:block" />
    </header>
  );
};
