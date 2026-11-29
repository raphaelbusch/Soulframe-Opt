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
    <header className="sticky top-0 z-30 border-b border-slate-200 dark:border-slate-800/90 bg-white/95 dark:bg-[#0B0F14]/95 backdrop-blur-sm">
      <div className="max-w-[1360px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
        <button
          type="button"
          onClick={() => onTabChange('allocator')}
          className="text-lg font-display font-bold tracking-tight text-slate-900 dark:text-slate-100 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C89B4B] rounded"
        >
          {t.brand}
        </button>

        <nav className="flex items-center gap-5 sm:gap-7 overflow-x-auto no-scrollbar">
          {navItems.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onTabChange(item.id)}
                className={`relative py-5 text-sm font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C89B4B] ${
                  isActive
                    ? 'text-slate-950 dark:text-[#E2BA6C]'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                {item.label}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 bottom-0 h-0.5 bg-[#9A7026] dark:bg-[#C89B4B]"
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
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold rounded-lg bg-[#9A7026] hover:bg-[#825D1D] dark:bg-[#C89B4B] dark:hover:bg-[#D4AA5B] text-white dark:text-slate-950 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C89B4B]"
          >
            <Download className="w-4 h-4" />
            <span className="hidden sm:inline">{t.exportBuild}</span>
          </button>
        </div>
      </div>
    </header>
  );
};
