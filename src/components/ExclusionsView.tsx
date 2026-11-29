import React, { useMemo, useState } from 'react';
import { CheckSquare, Search, Square } from 'lucide-react';
import { ArmorPiece, Talisman, Weapon } from '../types/soulframe';
import { COPY, Language } from '../utils/i18n';

interface ExclusionsViewProps {
  lang: Language;
  weapons: Weapon[];
  armor: ArmorPiece[];
  talismans: Talisman[];
  excludedItems: Set<string>;
  onToggleItem: (name: string) => void;
  onEnableAll: () => void;
  onDisableAll: () => void;
}

export const ExclusionsView: React.FC<ExclusionsViewProps> = ({
  lang,
  weapons,
  armor,
  talismans,
  excludedItems,
  onToggleItem,
  onEnableAll,
  onDisableAll
}) => {
  const t = COPY[lang];
  const [search, setSearch] = useState('');
  const q = search.toLowerCase().trim();

  const sortedWeapons = useMemo(
    () =>
      [...weapons]
        .filter((w) => !q || w.name.toLowerCase().includes(q))
        .sort((a, b) => a.name.localeCompare(b.name)),
    [weapons, q]
  );

  const sortedArmor = useMemo(
    () =>
      [...armor]
        .filter((a) => !q || a.name.toLowerCase().includes(q))
        .sort((a, b) => a.name.localeCompare(b.name)),
    [armor, q]
  );

  const sortedTalismans = useMemo(
    () =>
      [...talismans]
        .filter((tl) => !q || tl.name.toLowerCase().includes(q))
        .sort((a, b) => a.name.localeCompare(b.name)),
    [talismans, q]
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-display font-bold tracking-tight text-slate-900 dark:text-slate-100">
            {t.exclusions.title}
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400 max-w-2xl">
            {t.exclusions.subtitle}
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={onEnableAll}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#141B24] hover:border-[#C89B4B]"
          >
            <CheckSquare className="w-3.5 h-3.5 text-emerald-500" />
            <span>{t.exclusions.enableAll}</span>
          </button>
          <button
            type="button"
            onClick={onDisableAll}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#141B24] hover:border-red-400"
          >
            <Square className="w-3.5 h-3.5 text-slate-400" />
            <span>{t.exclusions.disableAll}</span>
          </button>
        </div>
      </div>

      <div className="relative max-w-md">
        <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={t.exclusions.search}
          className="w-full pl-10 pr-4 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#111720] focus:outline-none focus:ring-2 focus:ring-[#C89B4B]"
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {(
          [
            { title: t.exclusions.weapons, items: sortedWeapons },
            { title: t.exclusions.armor, items: sortedArmor },
            { title: t.exclusions.talismans, items: sortedTalismans }
          ] as const
        ).map(({ title, items }) => (
          <div
            key={title}
            className="bg-white dark:bg-[#111720] border border-slate-200 dark:border-slate-800 rounded-xl p-4 flex flex-col max-h-[540px]"
          >
            <div className="flex items-center justify-between pb-3 mb-3 border-b border-slate-200 dark:border-slate-800">
              <h2 className="font-display font-semibold text-sm text-slate-900 dark:text-slate-100">
                {title}
              </h2>
              <span className="text-xs font-mono-tabular text-slate-500">
                {items.filter((i) => !excludedItems.has(i.name)).length}/
                {items.length}
              </span>
            </div>

            <div className="overflow-y-auto space-y-1.5 pr-1">
              {items.map((item) => {
                const included = !excludedItems.has(item.name);
                return (
                  <label
                    key={item.name}
                    className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-md hover:bg-slate-50 dark:hover:bg-[#161E2A] cursor-pointer text-xs"
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <input
                        type="checkbox"
                        checked={included}
                        onChange={() => onToggleItem(item.name)}
                        className="w-3.5 h-3.5 rounded accent-[#C89B4B] shrink-0"
                      />
                      <span
                        className={`truncate ${
                          included
                            ? 'text-slate-800 dark:text-slate-200'
                            : 'text-slate-400 line-through'
                        }`}
                      >
                        {item.name}
                      </span>
                    </span>
                    {item.patch && (
                      <span className="text-[11px] font-semibold text-[#9A7026] dark:text-[#C89B4B] shrink-0">
                        {item.patch}
                        {item.event ? ` · ${item.event}` : ''}
                      </span>
                    )}
                  </label>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
