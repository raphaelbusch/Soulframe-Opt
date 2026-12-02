import React, { lazy, Suspense, useMemo, useState } from 'react';
import {
  ArrowRight,
  BookmarkPlus,
  ExternalLink,
  RotateCcw,
  Search,
  SlidersHorizontal
} from 'lucide-react';
import { PACTS, RUNES } from '../data/pactsAndRunes';
import {
  ArmorPiece,
  CalculatedArmorResult,
  CalculatedArmorStats,
  CalculatedWeaponResult,
  DefenseSkews,
  EnvoyBudgetConfig,
  QuestVirtueChoice,
  VirtueKey,
  VirtueSpread,
  Weapon
} from '../types/soulframe';
import {
  calculateArmorStats,
  calculateWeaponStats,
  computeBudgetBounds,
  getJoineryList,
  PACT_NODE_TIERS
} from '../utils/calculator';
import { COPY, Language } from '../utils/i18n';
import { PactSkillsPanel } from './PactSkillsPanel';

// Fill colour + filled percentage for the themed range sliders (.sf-range).
function rangeStyle(
  value: number,
  min: number,
  max: number,
  color: string
): React.CSSProperties {
  const pct = max > min ? ((Math.min(max, Math.max(min, value)) - min) / (max - min)) * 100 : 0;
  return {
    ['--range-color' as string]: color,
    ['--range-fill' as string]: `${pct}%`
  };
}

// recharts is heavy; load the radar chart in its own chunk.
const VirtueRadarChart = lazy(() =>
  import('./VirtueRadarChart').then((m) => ({ default: m.VirtueRadarChart }))
);

interface AllocatorViewProps {
  lang: Language;
  weapons: Weapon[];
  armor: ArmorPiece[];
  excludedItems: Set<string>;
  stats: VirtueSpread;
  onStatsChange: (stats: VirtueSpread) => void;
  envoyBudget: EnvoyBudgetConfig;
  onEnvoyBudgetChange: (budget: EnvoyBudgetConfig) => void;
  onSyncBudgetToMaxer: () => void;
  selectedPactId: string;
  onSelectPactId: (id: string) => void;
  selectedRuneId: string;
  onSelectRuneId: (id: string) => void;
  onSavePreset: (name: string) => void;
  onSendToMaxer: (weapon: Weapon) => void;
}

function getWikiUrl(name: string): string {
  return `https://wiki.avakot.org/wiki/${encodeURIComponent(name.replace(/ /g, '_'))}`;
}

export const AllocatorView: React.FC<AllocatorViewProps> = ({
  lang,
  weapons,
  armor,
  excludedItems,
  stats,
  onStatsChange,
  envoyBudget,
  onEnvoyBudgetChange,
  onSyncBudgetToMaxer,
  selectedPactId,
  onSelectPactId,
  selectedRuneId,
  onSelectRuneId,
  onSavePreset,
  onSendToMaxer
}) => {
  const t = COPY[lang];

  const [joineryEnabled, setJoineryEnabled] = useState(true);
  const [onlyP17, setOnlyP17] = useState(false);
  const [primaryClass, setPrimaryClass] = useState('all');
  const [primaryMoveset, setPrimaryMoveset] = useState('all');
  const [sidearmClass, setSidearmClass] = useState('all');
  const [sidearmMoveset, setSidearmMoveset] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [showSkews, setShowSkews] = useState(false);
  const [skews, setSkews] = useState<DefenseSkews>({
    physical: 1,
    magick: 1,
    stability: 1
  });
  const [presetSavedFlash, setPresetSavedFlash] = useState(false);

  const selectedPact = useMemo(
    () => PACTS.find((p) => p.id === selectedPactId) || PACTS[0],
    [selectedPactId]
  );

  const selectedRune = useMemo(
    () => RUNES.find((r) => r.id === selectedRuneId) || null,
    [selectedRuneId]
  );

  const primaryTypes = useMemo(() => {
    const set = new Set<string>();
    weapons
      .filter((w) => w.slot === 'Weapon' && !excludedItems.has(w.name))
      .forEach((w) => set.add(w.type));
    return Array.from(set).sort();
  }, [weapons, excludedItems]);

  const sidearmTypes = useMemo(() => {
    const set = new Set<string>();
    weapons
      .filter((w) => w.slot === 'Sidearm' && !excludedItems.has(w.name))
      .forEach((w) => set.add(w.type));
    return Array.from(set).sort();
  }, [weapons, excludedItems]);

  const primaryMovesets = useMemo(() => {
    if (primaryClass === 'all') return [];
    const set = new Set<string>();
    weapons
      .filter(
        (w) =>
          w.slot === 'Weapon' &&
          w.type === primaryClass &&
          !excludedItems.has(w.name) &&
          w.moveset !== 'Unknown'
      )
      .forEach((w) => set.add(w.moveset));
    return Array.from(set).sort();
  }, [weapons, excludedItems, primaryClass]);

  const sidearmMovesets = useMemo(() => {
    if (sidearmClass === 'all') return [];
    const set = new Set<string>();
    weapons
      .filter(
        (w) =>
          w.slot === 'Sidearm' &&
          w.type === sidearmClass &&
          !excludedItems.has(w.name) &&
          w.moveset !== 'Unknown'
      )
      .forEach((w) => set.add(w.moveset));
    return Array.from(set).sort();
  }, [weapons, excludedItems, sidearmClass]);

  const armorTrios = useMemo(() => {
    const allowed = armor.filter(
      (a) => !excludedItems.has(a.name) && (!onlyP17 || a.patch === 'P17')
    );
    const calc: CalculatedArmorResult[] = allowed.map((piece) => ({
      piece,
      calculated: calculateArmorStats(piece, stats, skews)
    }));

    const buildTrio = (
      scoreFn: (c: CalculatedArmorStats) => number,
      tieFn: (c: CalculatedArmorStats) => number
    ) => {
      const pickTop = (slot: 'Helm' | 'Cuirass' | 'Leggings') =>
        calc
          .filter((item) => item.piece.slot === slot)
          .sort(
            (a, b) =>
              scoreFn(b.calculated) - scoreFn(a.calculated) ||
              tieFn(b.calculated) - tieFn(a.calculated) ||
              b.calculated.total - a.calculated.total
          )[0] || null;

      const helm = pickTop('Helm');
      const cuirass = pickTop('Cuirass');
      const leggings = pickTop('Leggings');

      const totalPhys =
        (helm?.calculated.physical || 0) +
        (cuirass?.calculated.physical || 0) +
        (leggings?.calculated.physical || 0);
      const totalMag =
        (helm?.calculated.magick || 0) +
        (cuirass?.calculated.magick || 0) +
        (leggings?.calculated.magick || 0);
      const totalStab =
        (helm?.calculated.stability || 0) +
        (cuirass?.calculated.stability || 0) +
        (leggings?.calculated.stability || 0);
      const totalWeighted =
        Math.round(
          ((helm?.calculated.weightedTotal || 0) +
            (cuirass?.calculated.weightedTotal || 0) +
            (leggings?.calculated.weightedTotal || 0)) *
            10
        ) / 10;

      return {
        helm,
        cuirass,
        leggings,
        totalPhys,
        totalMag,
        totalStab,
        physPlusMag: totalPhys + totalMag,
        totalCombined: totalPhys + totalMag + totalStab,
        totalWeighted
      };
    };

    return {
      overall: buildTrio(
        (c) => c.weightedTotal,
        (c) => c.total
      ),
      physMag: buildTrio(
        (c) => c.physical + c.magick,
        (c) => c.total
      ),
      physical: buildTrio(
        (c) => c.physical,
        (c) => c.physical + c.magick
      ),
      magick: buildTrio(
        (c) => c.magick,
        (c) => c.physical + c.magick
      )
    };
  }, [armor, excludedItems, stats, skews, onlyP17]);

  const { topPrimaries, topSidearms } = useMemo(() => {
    const joineries = getJoineryList(joineryEnabled);
    const query = searchQuery.toLowerCase().trim();

    const buildWeaponRankings = (
      slot: 'Weapon' | 'Sidearm',
      classFilter: string,
      movesetFilter: string
    ): CalculatedWeaponResult[] => {
      const candidates = weapons.filter((w) => {
        if (w.slot !== slot) return false;
        if (excludedItems.has(w.name)) return false;
        if (onlyP17 && w.patch !== 'P17') return false;
        if (classFilter !== 'all' && w.type !== classFilter) return false;
        if (movesetFilter !== 'all' && w.moveset !== movesetFilter) return false;
        if (
          query &&
          !w.name.toLowerCase().includes(query) &&
          !w.type.toLowerCase().includes(query) &&
          !w.moveset.toLowerCase().includes(query) &&
          !(w.patch || '').toLowerCase().includes(query) &&
          !(w.event || '').toLowerCase().includes(query)
        ) {
          return false;
        }
        return true;
      });

      const results: CalculatedWeaponResult[] = [];
      for (const w of candidates) {
        // Pick the best joinery for this weapon given current stats
        let bestForWeapon: CalculatedWeaponResult | null = null;
        for (const j of joineries) {
          const jState =
            j.tier === 0 ? null : { enabled: true, virtue: j.virtue, tier: j.tier };
          const calc = calculateWeaponStats(w, stats, jState);
          const candidate: CalculatedWeaponResult = {
            weapon: w,
            displayName: j.tier > 0 ? `${w.name} (${j.name})` : w.name,
            joinery: j,
            calculated: calc
          };
          if (
            !bestForWeapon ||
            candidate.calculated.finalDamage > bestForWeapon.calculated.finalDamage ||
            (candidate.calculated.finalDamage ===
              bestForWeapon.calculated.finalDamage &&
              candidate.joinery.tier < bestForWeapon.joinery.tier)
          ) {
            bestForWeapon = candidate;
          }
        }
        if (bestForWeapon) results.push(bestForWeapon);
      }

      return results.sort(
        (a, b) =>
          b.calculated.finalDamage - a.calculated.finalDamage ||
          a.joinery.tier - b.joinery.tier ||
          a.weapon.name.localeCompare(b.weapon.name)
      );
    };

    return {
      topPrimaries: buildWeaponRankings('Weapon', primaryClass, primaryMoveset),
      topSidearms: buildWeaponRankings('Sidearm', sidearmClass, sidearmMoveset)
    };
  }, [
    weapons,
    excludedItems,
    stats,
    joineryEnabled,
    onlyP17,
    primaryClass,
    primaryMoveset,
    sidearmClass,
    sidearmMoveset,
    searchQuery
  ]);

  const bounds = useMemo(
    () => computeBudgetBounds(envoyBudget),
    [envoyBudget]
  );

  const remainingRaw =
    bounds.maxTotalCombined - (stats.courage + stats.spirit + stats.grace);
  const pointsRemaining = Math.max(0, remainingRaw);

  const updateVirtue = (key: VirtueKey, value: number) => {
    const parsed = Number.isNaN(value)
      ? bounds.minVirtues[key]
      : Math.round(value);
    const minAllowed = bounds.minVirtues[key];
    const maxAllowed = Math.min(
      bounds.maxVirtues[key],
      stats[key] + Math.max(0, remainingRaw)
    );
    const clamped = Math.max(minAllowed, Math.min(maxAllowed, parsed));
    onStatsChange({ ...stats, [key]: clamped });
  };

  const handleResetToMinimum = () => {
    onStatsChange({ ...bounds.minVirtues });
  };

  const handleQuickSave = () => {
    const defaultName = `${selectedPact.name} · ${stats.courage}C/${stats.spirit}S/${stats.grace}G`;
    onSavePreset(defaultName);
    setPresetSavedFlash(true);
    setTimeout(() => setPresetSavedFlash(false), 1600);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-display font-bold tracking-tight text-slate-900 dark:text-slate-100">
            {t.allocator.title}
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400 max-w-2xl">
            {t.allocator.subtitle}
          </p>
        </div>

        <button
          type="button"
          onClick={handleQuickSave}
          className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-raised text-slate-800 dark:text-slate-200 hover:border-accent-strong dark:hover:border-accent transition-colors whitespace-nowrap shrink-0"
        >
          <BookmarkPlus className="w-4 h-4 text-accent-strong dark:text-accent" />
          <span>{presetSavedFlash ? '✓' : t.allocator.savePreset}</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Control Sidebar */}
        <aside className="lg:col-span-4 space-y-5 bg-white dark:bg-surface border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                {t.allocator.envoyStats}
              </h2>
              <span className="text-xs font-mono-tabular text-slate-500 dark:text-slate-400">
                Lv. {bounds.envoyLevel} · {bounds.prismLimit} {t.allocator.prismPool}
              </span>
            </div>

            {/* Envoy Level Slider (1 to 19) */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <label
                  htmlFor="alloc-envoy-level"
                  className="font-medium text-slate-700 dark:text-slate-300"
                >
                  {t.allocator.envoyLevel}
                </label>
                <span className="font-mono-tabular font-semibold text-accent-strong dark:text-accent">
                  {envoyBudget.envoyLevel} / 19 ({bounds.prismLimit} pts)
                </span>
              </div>
              <input
                id="alloc-envoy-level"
                type="range"
                min={1}
                max={19}
                step={1}
                value={envoyBudget.envoyLevel}
                onChange={(e) =>
                  onEnvoyBudgetChange({
                    ...envoyBudget,
                    envoyLevel: parseInt(e.target.value, 10) || 1
                  })
                }
                className="sf-range"
                style={rangeStyle(envoyBudget.envoyLevel, 1, 19, 'var(--color-accent)')}
              />
              <div className="flex justify-between text-[10px] font-mono-tabular text-slate-400">
                <span>1 (17 pts)</span>
                <span>10 (26 pts)</span>
                <span>19 (35 pts)</span>
              </div>
            </div>

            {/* 3 Quests (+1 Virtue each) */}
            <div className="space-y-1.5">
              <div className="text-xs font-medium text-slate-700 dark:text-slate-300">
                {t.allocator.questsTitle}
              </div>
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    { key: 'wolf', label: t.allocator.questWolf },
                    { key: 'bear', label: t.allocator.questBear },
                    { key: 'inquisitor', label: t.allocator.questInquisitor }
                  ] as const
                ).map((q) => (
                  <div key={q.key}>
                    <label
                      htmlFor={`quest-${q.key}`}
                      className="block text-[11px] text-slate-500 dark:text-slate-400 mb-1 truncate"
                    >
                      {q.label}
                    </label>
                    <select
                      id={`quest-${q.key}`}
                      value={envoyBudget.quests[q.key]}
                      onChange={(e) =>
                        onEnvoyBudgetChange({
                          ...envoyBudget,
                          quests: {
                            ...envoyBudget.quests,
                            [q.key]: e.target.value as QuestVirtueChoice
                          }
                        })
                      }
                      className="w-full px-2 py-1.5 text-xs rounded-md border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-app text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-accent"
                    >
                      <option value="none">— (0)</option>
                      <option value="courage">Courage +1</option>
                      <option value="spirit">Spirit +1</option>
                      <option value="grace">Grace +1</option>
                    </select>
                  </div>
                ))}
              </div>
            </div>

            {/* Pact Virtue Points */}
            <div className="space-y-1.5">
              <div className="text-xs font-medium text-slate-700 dark:text-slate-300">
                {t.allocator.pactNodesTitle}
              </div>
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    {
                      key: 'courage',
                      label: "Mora's Pride",
                      textClass: 'text-[#C94440] dark:text-[#E57370]'
                    },
                    {
                      key: 'spirit',
                      label: "Iridis' Favour",
                      textClass: 'text-[#218874] dark:text-[#4AD1B7]'
                    },
                    {
                      key: 'grace',
                      label: "Saphene's Gift",
                      textClass: 'text-[#3172C9] dark:text-[#70ADFA]'
                    }
                  ] as const
                ).map((node) => (
                  <div key={node.key}>
                    <label
                      htmlFor={`pact-node-${node.key}`}
                      className={`block text-[11px] font-medium mb-1 truncate ${node.textClass}`}
                    >
                      {node.label}
                    </label>
                    <select
                      id={`pact-node-${node.key}`}
                      value={envoyBudget.pactNodes[node.key]}
                      onChange={(e) =>
                        onEnvoyBudgetChange({
                          ...envoyBudget,
                          pactNodes: {
                            ...envoyBudget.pactNodes,
                            [node.key]: parseInt(e.target.value, 10) || 0
                          }
                        })
                      }
                      className="w-full px-2 py-1.5 text-xs font-mono-tabular rounded-md border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-app text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-accent"
                    >
                      {PACT_NODE_TIERS.map((tier) => (
                        <option key={tier.tier} value={tier.bonus}>
                          {tier.tier} (+{tier.bonus})
                        </option>
                      ))}
                    </select>
                  </div>
                ))}
              </div>
            </div>

            {/* 3 Elixirs (+10 Virtue each, ON/OFF toggle) */}
            <div className="space-y-1.5">
              <div className="text-xs font-medium text-slate-700 dark:text-slate-300">
                {t.allocator.elixirsTitle}
              </div>
              <div className="space-y-1.5">
                {(
                  [
                    {
                      key: 'courage',
                      name: 'Curaidh',
                      bonusLabel: '+10 Courage',
                      textClass: 'text-[#C94440] dark:text-[#E57370]',
                      activeBg: 'bg-[#D9534F]'
                    },
                    {
                      key: 'spirit',
                      name: 'Dancing Galdre',
                      bonusLabel: '+10 Spirit',
                      textClass: 'text-[#218874] dark:text-[#4AD1B7]',
                      activeBg: 'bg-[#2CA58D]'
                    },
                    {
                      key: 'grace',
                      name: 'Shademaker',
                      bonusLabel: '+10 Grace',
                      textClass: 'text-[#3172C9] dark:text-[#70ADFA]',
                      activeBg: 'bg-[#4A8FE7]'
                    }
                  ] as const
                ).map((elx) => {
                  const isActive = Boolean(envoyBudget.elixirs?.[elx.key]);
                  return (
                    <div
                      key={elx.key}
                      className="flex items-center justify-between gap-2 py-1"
                    >
                      <div className="flex items-baseline gap-2 min-w-0">
                        <span className="text-xs font-medium text-slate-800 dark:text-slate-200 truncate">
                          {elx.name}
                        </span>
                        <span
                          className={`text-[11px] font-mono-tabular ${elx.textClass}`}
                        >
                          {elx.bonusLabel}
                        </span>
                      </div>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={isActive}
                        aria-label={`${elx.name} (${elx.bonusLabel})`}
                        onClick={() =>
                          onEnvoyBudgetChange({
                            ...envoyBudget,
                            elixirs: {
                              ...envoyBudget.elixirs,
                              [elx.key]: !isActive
                            }
                          })
                        }
                        className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-accent ${
                          isActive
                            ? elx.activeBg
                            : 'bg-slate-300 dark:bg-slate-700'
                        }`}
                      >
                        <span
                          className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow-xs transition-transform ${
                            isActive ? 'translate-x-4.5' : 'translate-x-1'
                          }`}
                        />
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Budget Summary & Actions */}
            <div className="py-2.5 border-y border-slate-200 dark:border-slate-800 space-y-1.5 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-600 dark:text-slate-400">
                  {t.allocator.pointsLeft}
                </span>
                <span
                  className={`font-mono-tabular font-semibold ${
                    pointsRemaining > 0
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : 'text-slate-800 dark:text-slate-200'
                  }`}
                >
                  {pointsRemaining} / {bounds.freePointsTotal}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-500 dark:text-slate-400">
                  {t.allocator.minPerVirtue}:{' '}
                  <span className="font-mono-tabular text-slate-700 dark:text-slate-300">
                    {bounds.minVirtues.courage}C / {bounds.minVirtues.spirit}S /{' '}
                    {bounds.minVirtues.grace}G
                  </span>
                </span>
                <span className="font-mono-tabular text-slate-500 dark:text-slate-400">
                  {t.allocator.maxSpendable}: {bounds.maxTotalCombined}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2 pt-1">
                <button
                  type="button"
                  onClick={handleResetToMinimum}
                  className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 transition-colors"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>{t.allocator.resetMin}</span>
                </button>
                <button
                  type="button"
                  onClick={onSyncBudgetToMaxer}
                  className="inline-flex items-center gap-1 text-xs font-medium text-accent-strong dark:text-accent hover:underline transition-colors"
                >
                  <span>{t.allocator.syncToMaxer}</span>
                  <ArrowRight className="w-3 h-3" />
                </button>
              </div>
            </div>

            {/* Virtue Sliders */}
            <div className="space-y-3">
              {(
                [
                  {
                    key: 'courage',
                    label: t.courage,
                    colorClass: 'text-[#C94440] dark:text-[#E57370]',
                    rangeColor: '#D9534F'
                  },
                  {
                    key: 'spirit',
                    label: t.spirit,
                    colorClass: 'text-[#218874] dark:text-[#4AD1B7]',
                    rangeColor: '#2CA58D'
                  },
                  {
                    key: 'grace',
                    label: t.grace,
                    colorClass: 'text-[#3172C9] dark:text-[#70ADFA]',
                    rangeColor: '#4A8FE7'
                  }
                ] as const
              ).map(({ key, label, colorClass, rangeColor }) => {
                const minVal = bounds.minVirtues[key];
                const maxVal = bounds.maxVirtues[key];
                return (
                  <div key={key} className="space-y-1.5">
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-baseline gap-2">
                        <label
                          htmlFor={`alloc-${key}`}
                          className={`text-sm font-medium ${colorClass}`}
                        >
                          {label}
                        </label>
                        <span className="text-[11px] font-mono-tabular text-slate-500 dark:text-slate-400">
                          {t.allocator.minShort} {minVal} · {t.allocator.maxShort} {maxVal}
                        </span>
                      </div>
                      <input
                        id={`alloc-${key}`}
                        type="number"
                        min={minVal}
                        max={maxVal}
                        value={stats[key]}
                        onChange={(e) =>
                          updateVirtue(key, parseInt(e.target.value, 10))
                        }
                        className="w-20 px-2.5 py-1 text-right text-sm font-mono-tabular rounded-md border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-app text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-accent"
                      />
                    </div>
                    <input
                      type="range"
                      min={minVal}
                      max={maxVal}
                      value={Math.max(minVal, Math.min(maxVal, stats[key]))}
                      onChange={(e) =>
                        updateVirtue(key, parseInt(e.target.value, 10))
                      }
                      className="sf-range"
                      style={rangeStyle(stats[key], minVal, maxVal, rangeColor)}
                    />
                  </div>
                );
              })}
            </div>

            <div className="mt-4 pt-4 border-t border-slate-200 dark:border-slate-800">
              <div className="mb-1">
                <h3 className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                  {t.allocator.radarTitle}
                </h3>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  {t.allocator.radarSubtitle}
                </p>
              </div>
              <Suspense
                fallback={<div className="h-64" aria-hidden="true" />}
              >
                <VirtueRadarChart stats={stats} lang={lang} />
              </Suspense>
            </div>
          </div>

          <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-3">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              {t.allocator.pactAndRune}
            </h2>

            <div className="space-y-1">
              <label
                htmlFor="alloc-pact"
                className="block text-xs font-medium text-slate-600 dark:text-slate-400"
              >
                {t.allocator.selectPact}
              </label>
              <select
                id="alloc-pact"
                value={selectedPactId}
                onChange={(e) => onSelectPactId(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-app text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-accent"
              >
                {PACTS.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                    {p.patch ? ` (${p.patch}${p.event ? ` · ${p.event}` : ''})` : ''}
                  </option>
                ))}
              </select>
              <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed pt-1">
                {lang === 'pt' ? selectedPact.notesPt : selectedPact.notesEn}
              </p>
            </div>

            <div className="space-y-1">
              <label
                htmlFor="alloc-rune"
                className="block text-xs font-medium text-slate-600 dark:text-slate-400"
              >
                {t.allocator.selectRune}
              </label>
              <select
                id="alloc-rune"
                value={selectedRuneId}
                onChange={(e) => onSelectRuneId(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-app text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-accent"
              >
                <option value="">{t.allocator.noRune}</option>
                {RUNES.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name} · {r.combatArt}
                    {r.patch ? ` (${r.patch}${r.event ? ` · ${r.event}` : ''})` : ''}
                  </option>
                ))}
              </select>
              {selectedRune && (
                <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed pt-1">
                  <span className="font-medium text-slate-700 dark:text-slate-300">
                    Slot {selectedRune.totemSlot}
                  </span>{' '}
                  · {lang === 'pt' ? selectedRune.effectPt : selectedRune.effectEn}
                </p>
              )}
            </div>
          </div>

          <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-3">
            <label className="flex items-center gap-2.5 text-sm text-slate-700 dark:text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={joineryEnabled}
                onChange={(e) => setJoineryEnabled(e.target.checked)}
                className="w-4 h-4 rounded accent-accent"
              />
              <span>{t.allocator.joineries}</span>
            </label>

            <label className="flex items-center gap-2.5 text-sm text-slate-700 dark:text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={onlyP17}
                onChange={(e) => setOnlyP17(e.target.checked)}
                className="w-4 h-4 rounded accent-accent"
              />
              <span>{t.allocator.includeP17Only}</span>
            </label>
          </div>

          <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-3">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              {t.allocator.weaponFilters}
            </h2>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
                  {t.allocator.primaryClass}
                </label>
                <select
                  value={primaryClass}
                  onChange={(e) => {
                    setPrimaryClass(e.target.value);
                    setPrimaryMoveset('all');
                  }}
                  className="w-full px-2.5 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-app text-slate-900 dark:text-slate-100"
                >
                  <option value="all">{t.allocator.allPrimaries}</option>
                  {primaryTypes.map((type) => (
                    <option key={type} value={type}>
                      {type}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
                  {t.allocator.sidearmClass}
                </label>
                <select
                  value={sidearmClass}
                  onChange={(e) => {
                    setSidearmClass(e.target.value);
                    setSidearmMoveset('all');
                  }}
                  className="w-full px-2.5 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-app text-slate-900 dark:text-slate-100"
                >
                  <option value="all">{t.allocator.allSidearms}</option>
                  {sidearmTypes.map((type) => (
                    <option key={type} value={type}>
                      {type}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {primaryMovesets.length > 0 && (
              <div>
                <label className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
                  {t.allocator.primaryClass} · {t.allocator.moveset}
                </label>
                <select
                  value={primaryMoveset}
                  onChange={(e) => setPrimaryMoveset(e.target.value)}
                  className="w-full px-2.5 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-app text-slate-900 dark:text-slate-100"
                >
                  <option value="all">{t.allocator.anyMoveset}</option>
                  {primaryMovesets.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {sidearmMovesets.length > 0 && (
              <div>
                <label className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
                  {t.allocator.sidearmClass} · {t.allocator.moveset}
                </label>
                <select
                  value={sidearmMoveset}
                  onChange={(e) => setSidearmMoveset(e.target.value)}
                  className="w-full px-2.5 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-app text-slate-900 dark:text-slate-100"
                >
                  <option value="all">{t.allocator.anyMoveset}</option>
                  {sidearmMovesets.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <button
              type="button"
              onClick={() => setShowSkews((v) => !v)}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>{t.allocator.defenseSkews}</span>
            </button>

            {showSkews && (
              <div className="grid grid-cols-3 gap-2 pt-1">
                {(
                  [
                    { key: 'physical', label: t.allocator.physical },
                    { key: 'magick', label: t.allocator.magick },
                    { key: 'stability', label: t.allocator.stability }
                  ] as const
                ).map((item) => (
                  <div key={item.key}>
                    <label className="block text-[11px] text-slate-500 dark:text-slate-400 mb-1">
                      {item.label}
                    </label>
                    <input
                      type="number"
                      step="0.1"
                      min="0"
                      value={skews[item.key]}
                      onChange={(e) =>
                        setSkews({
                          ...skews,
                          [item.key]: parseFloat(e.target.value) || 0
                        })
                      }
                      className="w-full px-2 py-1 text-xs font-mono-tabular rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-app"
                    />
                  </div>
                ))}
              </div>
            )}
          </div>
        </aside>

        {/* Right Results Canvas */}
        <section className="lg:col-span-8 space-y-6">
          <PactSkillsPanel
            lang={lang}
            selectedPact={selectedPact}
            onSelectPactId={onSelectPactId}
            virtues={stats}
            armorPhysical={armorTrios.overall.totalPhys}
          />

          {/* Best Armor Trio + 3 Alternatives */}
          <div className="bg-white dark:bg-surface border border-slate-200 dark:border-slate-800 rounded-xl p-5">
            <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
              <div>
                <h2 className="text-lg font-display font-semibold text-slate-900 dark:text-slate-100">
                  {t.allocator.bestArmorSet}
                </h2>
                <div className="text-xs font-medium text-accent-strong dark:text-accent mt-0.5">
                  {t.allocator.bestArmorOverall}
                </div>
                <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-600 dark:text-slate-400 font-mono-tabular">
                  <span>
                    {t.allocator.physical}: {armorTrios.overall.totalPhys}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>
                    {t.allocator.magick}: {armorTrios.overall.totalMag}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>
                    {t.allocator.stability}: {armorTrios.overall.totalStab}
                  </span>
                </div>
              </div>
              <div className="text-right">
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  {t.allocator.totalDef}
                </div>
                <div className="text-xl font-mono-tabular font-bold text-accent-strong dark:text-accent">
                  {armorTrios.overall.totalWeighted}
                </div>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-1 md:grid-cols-3 gap-4">
              {(
                [
                  { label: 'Helm', data: armorTrios.overall.helm },
                  { label: 'Cuirass', data: armorTrios.overall.cuirass },
                  { label: 'Leggings', data: armorTrios.overall.leggings }
                ] as const
              ).map(({ label, data }) => (
                <div
                  key={label}
                  className="p-3.5 rounded-lg bg-slate-50 dark:bg-inset border border-slate-200/80 dark:border-slate-800/80"
                >
                  <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 mb-1">
                    <span>{label}</span>
                    {data?.piece.patch && (
                      <span className="font-semibold text-accent-strong dark:text-accent">
                        {data.piece.patch}
                        {data.piece.event ? ` · ${data.piece.event}` : ''}
                      </span>
                    )}
                  </div>
                  {data ? (
                    <>
                      <a
                        href={getWikiUrl(data.piece.name)}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 font-medium text-sm text-slate-900 dark:text-slate-100 hover:text-accent-strong dark:hover:text-accent transition-colors"
                      >
                        <span>{data.piece.name}</span>
                        <ExternalLink className="w-3 h-3 opacity-60 shrink-0" />
                      </a>
                      <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                        {data.piece.set} ·{' '}
                        <span
                          className={
                            data.calculated.requirementsMet
                              ? 'text-emerald-600 dark:text-emerald-400'
                              : 'text-amber-600 dark:text-amber-400'
                          }
                        >
                          {data.calculated.requirementsMet
                            ? t.allocator.reqsMet
                            : t.allocator.reqsMissing}
                        </span>
                      </div>
                      <div className="mt-2.5 flex items-center justify-between text-xs font-mono-tabular text-slate-700 dark:text-slate-300">
                        <span>P {data.calculated.physical}</span>
                        <span>M {data.calculated.magick}</span>
                        <span>S {data.calculated.stability}</span>
                      </div>
                    </>
                  ) : (
                    <p className="text-xs text-slate-500">—</p>
                  )}
                </div>
              ))}
            </div>

            {/* 3 Alternative Armor Focus Trios */}
            <div className="mt-5 pt-4 border-t border-slate-200 dark:border-slate-800">
              <div className="text-xs font-semibold text-slate-700 dark:text-slate-300 mb-3">
                {t.allocator.altArmorTitle}
              </div>

              <div className="divide-y divide-slate-200/80 dark:divide-slate-800/80">
                {(
                  [
                    {
                      id: 'physMag',
                      title: t.allocator.altArmorPhysMag,
                      highlightLabel: `${t.allocator.physical} + ${t.allocator.magick}`,
                      highlightValue: armorTrios.physMag.physPlusMag,
                      highlightClass: 'text-accent-strong dark:text-accent',
                      trio: armorTrios.physMag
                    },
                    {
                      id: 'physical',
                      title: t.allocator.altArmorPhys,
                      highlightLabel: t.allocator.physical,
                      highlightValue: armorTrios.physical.totalPhys,
                      highlightClass: 'text-[#C94440] dark:text-[#E57370]',
                      trio: armorTrios.physical
                    },
                    {
                      id: 'magick',
                      title: t.allocator.altArmorMag,
                      highlightLabel: t.allocator.magick,
                      highlightValue: armorTrios.magick.totalMag,
                      highlightClass: 'text-[#3172C9] dark:text-[#70ADFA]',
                      trio: armorTrios.magick
                    }
                  ] as const
                ).map((alt) => (
                  <div key={alt.id} className="py-3.5 first:pt-1 last:pb-0">
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
                      <div className="flex items-baseline gap-2.5">
                        <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                          {alt.title}
                        </span>
                        <span
                          className={`text-xs font-mono-tabular font-bold ${alt.highlightClass}`}
                        >
                          {alt.highlightLabel}: {alt.highlightValue}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 text-xs font-mono-tabular text-slate-500 dark:text-slate-400">
                        <span>P {alt.trio.totalPhys}</span>
                        <span aria-hidden="true">·</span>
                        <span>M {alt.trio.totalMag}</span>
                        <span aria-hidden="true">·</span>
                        <span>S {alt.trio.totalStab}</span>
                        <span aria-hidden="true">·</span>
                        <span className="text-slate-700 dark:text-slate-300 font-medium">
                          Total {alt.trio.totalCombined}
                        </span>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                      {(
                        [
                          { label: 'Helm', data: alt.trio.helm },
                          { label: 'Cuirass', data: alt.trio.cuirass },
                          { label: 'Leggings', data: alt.trio.leggings }
                        ] as const
                      ).map(({ label, data }) => (
                        <div
                          key={label}
                          className="flex flex-col justify-between text-xs py-1.5 px-2.5 rounded-md bg-slate-50/80 dark:bg-inset"
                        >
                          <div className="flex items-center justify-between gap-1 text-[11px] text-slate-500 dark:text-slate-400">
                            <span className="truncate">
                              {label}
                              {data?.piece.patch ? ` · ${data.piece.patch}` : ''}
                            </span>
                            {data && (
                              <span
                                className={
                                  data.calculated.requirementsMet
                                    ? 'text-emerald-600 dark:text-emerald-400'
                                    : 'text-amber-600 dark:text-amber-400'
                                }
                              >
                                {data.calculated.requirementsMet
                                  ? t.allocator.reqsMet
                                  : t.allocator.reqsMissing}
                              </span>
                            )}
                          </div>
                          {data ? (
                            <>
                              <a
                                href={getWikiUrl(data.piece.name)}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-1 font-medium text-slate-800 dark:text-slate-200 hover:text-accent-strong dark:hover:text-accent truncate mt-0.5"
                              >
                                <span className="truncate">{data.piece.name}</span>
                                <ExternalLink className="w-3 h-3 opacity-50 shrink-0" />
                              </a>
                              <div className="mt-1 flex items-center gap-2 font-mono-tabular text-[11px] text-slate-600 dark:text-slate-400">
                                <span>P {data.calculated.physical}</span>
                                <span>M {data.calculated.magick}</span>
                                <span>S {data.calculated.stability}</span>
                              </div>
                            </>
                          ) : (
                            <span className="text-slate-500">—</span>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Search bar for weapon results */}
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t.compendium.searchPlaceholder}
              className="w-full pl-10 pr-4 py-2.5 text-sm rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-surface text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-accent"
            />
          </div>

          {/* Weapon Tables */}
          {(
            [
              { title: t.allocator.topPrimaries, list: topPrimaries },
              { title: t.allocator.topSidearms, list: topSidearms }
            ] as const
          ).map(({ title, list }) => (
            <div
              key={title}
              className="bg-white dark:bg-surface border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden"
            >
              <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
                <h2 className="text-base font-display font-semibold text-slate-900 dark:text-slate-100">
                  {title}
                </h2>
                <span className="text-xs font-mono-tabular text-slate-500 dark:text-slate-400">
                  {list.length}
                </span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400 bg-slate-50/70 dark:bg-inset">
                      <th className="py-2.5 px-4 font-medium">#</th>
                      <th className="py-2.5 px-4 font-medium">{t.allocator.weaponJoineryCol}</th>
                      <th className="py-2.5 px-4 font-medium">{t.allocator.classCol}</th>
                      <th className="py-2.5 px-4 font-medium text-right">
                        {t.allocator.base}
                      </th>
                      <th className="py-2.5 px-4 font-medium text-right">
                        {t.allocator.bonus}
                      </th>
                      <th className="py-2.5 px-4 font-medium text-right">
                        {t.allocator.dmg}
                      </th>
                      <th className="py-2.5 px-4 font-medium text-right">
                        Cap
                      </th>
                      <th className="py-2.5 px-4 font-medium text-right"></th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200/70 dark:divide-slate-800/70">
                    {list.slice(0, 15).map((item, idx) => (
                      <tr
                        key={`${item.weapon.name}-${item.joinery.name}`}
                        className="hover:bg-slate-50 dark:hover:bg-raised transition-colors"
                      >
                        <td className="py-2.5 px-4 font-mono-tabular text-xs text-slate-500">
                          {idx + 1}
                        </td>
                        <td className="py-2.5 px-4">
                          <div className="flex items-center gap-2">
                            <a
                              href={getWikiUrl(item.weapon.name)}
                              target="_blank"
                              rel="noreferrer"
                              className="font-medium text-slate-900 dark:text-slate-100 hover:text-accent-strong dark:hover:text-accent"
                            >
                              {item.weapon.name}
                            </a>
                            {item.weapon.patch && (
                              <span className="text-[11px] font-semibold text-accent-strong dark:text-accent">
                                {item.weapon.patch}
                                {item.weapon.event ? ` · ${item.weapon.event}` : ''}
                              </span>
                            )}
                          </div>
                          <div className="text-xs text-slate-500 dark:text-slate-400">
                            {item.joinery.tier > 0
                              ? item.joinery.name
                              : t.allocator.noJoinery}
                            {' · '}
                            <span
                              className={
                                item.calculated.requirementsMet
                                  ? 'text-emerald-600 dark:text-emerald-400'
                                  : 'text-amber-600 dark:text-amber-400'
                              }
                            >
                              {item.calculated.requirementsMet
                                ? t.allocator.reqsMet
                                : `Req ${item.weapon.requirements.courage}C/${item.weapon.requirements.spirit}S/${item.weapon.requirements.grace}G`}
                            </span>
                          </div>
                        </td>
                        <td className="py-2.5 px-4 text-xs text-slate-600 dark:text-slate-400">
                          {item.weapon.type}
                          {item.weapon.moveset &&
                            item.weapon.moveset !== 'Unknown' &&
                            ` · ${item.weapon.moveset}`}
                        </td>
                        <td className="py-2.5 px-4 text-right font-mono-tabular text-slate-600 dark:text-slate-400">
                          {item.calculated.baseDamage}
                        </td>
                        <td className="py-2.5 px-4 text-right font-mono-tabular text-emerald-600 dark:text-emerald-400">
                          +{item.calculated.bonusDamage}
                        </td>
                        <td className="py-2.5 px-4 text-right font-mono-tabular font-bold text-slate-900 dark:text-slate-100">
                          {item.calculated.finalDamage}
                        </td>
                        <td className="py-2.5 px-4 text-right font-mono-tabular text-xs text-slate-500">
                          {item.weapon.damageCap}
                        </td>
                        <td className="py-2.5 px-4 text-right">
                          <button
                            type="button"
                            onClick={() => onSendToMaxer(item.weapon)}
                            className="text-xs font-medium text-accent-strong dark:text-accent hover:underline whitespace-nowrap"
                          >
                            {t.allocator.maximizeBtn}
                          </button>
                        </td>
                      </tr>
                    ))}
                    {list.length === 0 && (
                      <tr>
                        <td
                          colSpan={8}
                          className="py-6 text-center text-sm text-slate-500"
                        >
                          {t.allocator.noFilterMatch}
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          ))}
        </section>
      </div>
    </div>
  );
};
