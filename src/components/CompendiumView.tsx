import React, { useMemo, useState } from 'react';
import { ExternalLink, Search } from 'lucide-react';
import { PACTS, RUNES } from '../data/pactsAndRunes';
import { ArmorPiece, Talisman, Weapon } from '../types/soulframe';
import { COPY, Language } from '../utils/i18n';

interface CompendiumViewProps {
  lang: Language;
  weapons: Weapon[];
  armor: ArmorPiece[];
  talismans: Talisman[];
  onSendToMaxer: (weapon: Weapon) => void;
}

type CompendiumSection = 'weapons' | 'armor' | 'talismans' | 'pacts' | 'runes';

function getWikiUrl(name: string): string {
  return `https://wiki.avakot.org/wiki/${encodeURIComponent(name.replace(/ /g, '_'))}`;
}

export const CompendiumView: React.FC<CompendiumViewProps> = ({
  lang,
  weapons,
  armor,
  talismans,
  onSendToMaxer
}) => {
  const t = COPY[lang];
  const [section, setSection] = useState<CompendiumSection>('weapons');
  const [onlyP17, setOnlyP17] = useState(false);
  const [search, setSearch] = useState('');

  const q = search.toLowerCase().trim();

  const filteredWeapons = useMemo(
    () =>
      weapons
        .filter((w) => !onlyP17 || w.patch === 'P17')
        .filter(
          (w) =>
            !q ||
            w.name.toLowerCase().includes(q) ||
            w.type.toLowerCase().includes(q) ||
            w.moveset.toLowerCase().includes(q) ||
            (w.origin || '').toLowerCase().includes(q) ||
            (w.patch || '').toLowerCase().includes(q) ||
            (w.event || '').toLowerCase().includes(q)
        )
        .sort((a, b) => a.name.localeCompare(b.name)),
    [weapons, onlyP17, q]
  );

  const filteredArmor = useMemo(
    () =>
      armor
        .filter((a) => !onlyP17 || a.patch === 'P17')
        .filter(
          (a) =>
            !q ||
            a.name.toLowerCase().includes(q) ||
            a.set.toLowerCase().includes(q) ||
            a.slot.toLowerCase().includes(q) ||
            (a.patch || '').toLowerCase().includes(q) ||
            (a.event || '').toLowerCase().includes(q)
        )
        .sort((a, b) => a.name.localeCompare(b.name)),
    [armor, onlyP17, q]
  );

  const filteredTalismans = useMemo(
    () =>
      talismans
        .filter((tl) => !onlyP17 || tl.patch === 'P17')
        .filter(
          (tl) =>
            !q ||
            tl.name.toLowerCase().includes(q) ||
            tl.set.toLowerCase().includes(q) ||
            tl.rarity.toLowerCase().includes(q) ||
            (tl.patch || '').toLowerCase().includes(q) ||
            (tl.event || '').toLowerCase().includes(q)
        )
        .sort((a, b) => a.name.localeCompare(b.name)),
    [talismans, onlyP17, q]
  );

  const filteredPacts = useMemo(
    () =>
      PACTS.filter((p) => !onlyP17 || p.patch === 'P17').filter(
        (p) =>
          !q ||
          p.name.toLowerCase().includes(q) ||
          (p.patch || '').toLowerCase().includes(q) ||
          (p.event || '').toLowerCase().includes(q) ||
          p.arcanics.some((a) => a.name.toLowerCase().includes(q))
      ),
    [onlyP17, q]
  );

  const filteredRunes = useMemo(
    () =>
      RUNES.filter((r) => !onlyP17 || r.patch === 'P17').filter(
        (r) =>
          !q ||
          r.name.toLowerCase().includes(q) ||
          r.combatArt.toLowerCase().includes(q) ||
          (r.patch || '').toLowerCase().includes(q) ||
          (r.event || '').toLowerCase().includes(q)
      ),
    [onlyP17, q]
  );

  const tabs: { id: CompendiumSection; label: string; count: number }[] = [
    { id: 'weapons', label: t.compendium.tabWeapons, count: weapons.length },
    { id: 'armor', label: t.compendium.tabArmor, count: armor.length },
    {
      id: 'talismans',
      label: t.compendium.tabTalismans,
      count: talismans.length
    },
    { id: 'pacts', label: t.compendium.tabPacts, count: PACTS.length },
    { id: 'runes', label: t.compendium.tabRunes, count: RUNES.length }
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-display font-bold tracking-tight text-slate-900 dark:text-slate-100">
          {t.compendium.title}
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400 max-w-2xl">
          {t.compendium.subtitle}
        </p>
      </div>

      {/* Filter & Section Controls */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-200/70 dark:bg-[#121923] border border-slate-200 dark:border-slate-800 overflow-x-auto">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSection(tab.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                section === tab.id
                  ? 'bg-white dark:bg-[#1E2735] text-slate-900 dark:text-[#E2BA6C] shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              {tab.label} ({tab.count})
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-4">
          <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-300 cursor-pointer">
            <input
              type="checkbox"
              checked={onlyP17}
              onChange={(e) => setOnlyP17(e.target.checked)}
              className="w-4 h-4 rounded accent-[#C89B4B]"
            />
            <span>{t.compendium.onlyP17}</span>
          </label>

          <div className="relative w-64">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t.compendium.searchPlaceholder}
              className="w-full pl-9 pr-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#111720] text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#C89B4B]"
            />
          </div>
        </div>
      </div>

      {/* Weapons Table */}
      {section === 'weapons' && (
        <div className="bg-white dark:bg-[#111720] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-[#0D1219]">
                  <th className="py-2.5 px-4 font-medium">{t.compendium.nameCol}</th>
                  <th className="py-2.5 px-4 font-medium">{t.compendium.slotClassCol}</th>
                  <th className="py-2.5 px-4 font-medium">{t.compendium.reqsCol}</th>
                  <th className="py-2.5 px-4 font-medium">{t.compendium.attunementCol}</th>
                  <th className="py-2.5 px-4 font-medium text-right">{t.compendium.lvlRangeCol}</th>
                  <th className="py-2.5 px-4 font-medium text-right">Cap</th>
                  <th className="py-2.5 px-4 font-medium text-right"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/70 dark:divide-slate-800/70">
                {filteredWeapons.map((w) => (
                  <tr
                    key={w.name}
                    className="hover:bg-slate-50 dark:hover:bg-[#161E2A] transition-colors"
                  >
                    <td className="py-2.5 px-4">
                      <a
                        href={getWikiUrl(w.name)}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 font-medium text-slate-900 dark:text-slate-100 hover:text-[#C89B4B]"
                      >
                        <span>{w.name}</span>
                        <ExternalLink className="w-3 h-3 opacity-50" />
                      </a>
                      {w.patch && (
                        <span className="ml-2 text-xs font-semibold text-[#9A7026] dark:text-[#C89B4B]">
                          {w.patch}
                          {w.event ? ` · ${w.event}` : ''}
                        </span>
                      )}
                    </td>
                    <td className="py-2.5 px-4 text-xs text-slate-600 dark:text-slate-400">
                      {w.slot} · {w.type}
                      {w.moveset && w.moveset !== 'Unknown' && ` · ${w.moveset}`}
                    </td>
                    <td className="py-2.5 px-4 text-xs font-mono-tabular text-slate-600 dark:text-slate-400">
                      {w.requirements.courage}C / {w.requirements.spirit}S /{' '}
                      {w.requirements.grace}G
                    </td>
                    <td className="py-2.5 px-4 text-xs font-mono-tabular text-slate-600 dark:text-slate-400">
                      {w.attunement.courage}C / {w.attunement.spirit}S /{' '}
                      {w.attunement.grace}G
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono-tabular text-xs">
                      {w.baseAttack} → {w.maxAttack}
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono-tabular font-semibold">
                      {w.damageCap}
                    </td>
                    <td className="py-2.5 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => onSendToMaxer(w)}
                        className="text-xs font-medium text-[#9A7026] dark:text-[#C89B4B] hover:underline whitespace-nowrap"
                      >
                        {t.compendium.useInMaxer}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Armor Table */}
      {section === 'armor' && (
        <div className="bg-white dark:bg-[#111720] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-[#0D1219]">
                  <th className="py-2.5 px-4 font-medium">{t.compendium.pieceCol}</th>
                  <th className="py-2.5 px-4 font-medium">{t.compendium.slotSetCol}</th>
                  <th className="py-2.5 px-4 font-medium">{t.compendium.reqsCol}</th>
                  <th className="py-2.5 px-4 font-medium text-right">{t.allocator.physical}</th>
                  <th className="py-2.5 px-4 font-medium text-right">{t.allocator.magick}</th>
                  <th className="py-2.5 px-4 font-medium text-right">{t.allocator.stability}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/70 dark:divide-slate-800/70">
                {filteredArmor.map((a) => (
                  <tr
                    key={a.name}
                    className="hover:bg-slate-50 dark:hover:bg-[#161E2A] transition-colors"
                  >
                    <td className="py-2.5 px-4">
                      <a
                        href={getWikiUrl(a.name)}
                        target="_blank"
                        rel="noreferrer"
                        className="font-medium text-slate-900 dark:text-slate-100 hover:text-[#C89B4B]"
                      >
                        {a.name}
                      </a>
                      {a.patch && (
                        <span className="ml-2 text-xs font-semibold text-[#9A7026] dark:text-[#C89B4B]">
                          {a.patch}
                          {a.event ? ` · ${a.event}` : ''}
                        </span>
                      )}
                    </td>
                    <td className="py-2.5 px-4 text-xs text-slate-600 dark:text-slate-400">
                      {a.slot} · {a.set}
                    </td>
                    <td className="py-2.5 px-4 text-xs font-mono-tabular text-slate-600 dark:text-slate-400">
                      {a.requirements.courage}C / {a.requirements.spirit}S /{' '}
                      {a.requirements.grace}G
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono-tabular">
                      {a.baseStats.physical}
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono-tabular">
                      {a.baseStats.magick}
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono-tabular">
                      {a.baseStats.stability}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Talismans */}
      {section === 'talismans' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredTalismans.map((tl) => (
            <div
              key={tl.name}
              className="p-4 rounded-xl bg-white dark:bg-[#111720] border border-slate-200 dark:border-slate-800"
            >
              <div className="flex items-center justify-between gap-2">
                <a
                  href={getWikiUrl(tl.name)}
                  target="_blank"
                  rel="noreferrer"
                  className="font-semibold text-sm text-slate-900 dark:text-slate-100 hover:text-[#C89B4B]"
                >
                  {tl.name}
                </a>
                {tl.patch && (
                  <span className="text-xs font-semibold text-[#9A7026] dark:text-[#C89B4B] text-right">
                    {tl.patch}
                    {tl.event ? ` · ${tl.event}` : ''}
                  </span>
                )}
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                {tl.set} · {tl.rarity}
              </div>
              <div className="mt-3 pt-2.5 border-t border-slate-100 dark:border-slate-800 font-mono-tabular text-xs flex items-center gap-4">
                <span>+{tl.stats.courage} Courage</span>
                <span>+{tl.stats.spirit} Spirit</span>
                <span>+{tl.stats.grace} Grace</span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Pacts */}
      {section === 'pacts' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredPacts.map((pact) => (
            <div
              key={pact.id}
              className="p-5 rounded-xl bg-white dark:bg-[#111720] border border-slate-200 dark:border-slate-800 space-y-3"
            >
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-base font-display font-bold text-slate-900 dark:text-slate-100">
                    {pact.name}
                  </h3>
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    {lang === 'pt' ? pact.titlePt : pact.titleEn} ·{' '}
                    <span className="capitalize">{pact.primaryVirtue}</span>
                  </div>
                </div>
                {pact.patch && (
                  <span className="text-xs font-semibold text-[#9A7026] dark:text-[#C89B4B]">
                    {pact.patch}
                    {pact.event ? ` · ${pact.event}` : ''}
                  </span>
                )}
              </div>

              <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                {pact.arcanics.map((arc) => (
                  <div key={arc.name} className="text-xs">
                    <span className="font-semibold text-slate-800 dark:text-slate-200">
                      {arc.name}
                    </span>{' '}
                    <span className="text-slate-400">({arc.virtue})</span>:{' '}
                    <span className="text-slate-600 dark:text-slate-400">
                      {lang === 'pt' ? arc.descriptionPt : arc.descriptionEn}
                    </span>
                  </div>
                ))}
              </div>

              <div className="text-xs text-slate-500 dark:text-slate-400 pt-1">
                {t.allocator.passives}:{' '}
                {pact.passives
                  .map(
                    (pas) =>
                      `${pas.name} (${lang === 'pt' ? pas.effectPt : pas.effectEn})`
                  )
                  .join(' · ')}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Runes */}
      {section === 'runes' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredRunes.map((rune) => (
            <div
              key={rune.id}
              className="p-4 rounded-xl bg-white dark:bg-[#111720] border border-slate-200 dark:border-slate-800 space-y-2"
            >
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-semibold text-sm text-slate-900 dark:text-slate-100">
                  {rune.name}
                </h3>
                {rune.patch && (
                  <span className="text-xs font-semibold text-[#9A7026] dark:text-[#C89B4B]">
                    {rune.patch}
                    {rune.event ? ` · ${rune.event}` : ''}
                  </span>
                )}
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400 capitalize">
                {rune.combatArt} · Slot {rune.totemSlot}
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed pt-1">
                {lang === 'pt' ? rune.effectPt : rune.effectEn}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
