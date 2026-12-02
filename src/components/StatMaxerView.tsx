import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  BookmarkPlus,
  Calculator,
  Check,
  CheckCircle2,
  Crosshair,
  ExternalLink,
  Link2,
  SlidersHorizontal,
  Sparkles,
  X,
  XCircle
} from 'lucide-react';
import {
  ArmorPiece,
  BreakpointStatus,
  DefenseSkews,
  MaxerTargetObjective,
  PactPreference,
  StatMaxerResult,
  Talisman,
  VirtueSpread,
  Weapon
} from '../types/soulframe';
import {
  EnvoyBudgetBounds,
  evaluateBuildBreakpoints,
  MAX_MAXER_TOTAL_POINTS,
  MAX_PACT_POINTS,
  solveStatMaxerAsync
} from '../utils/calculator';
import { COPY, Language } from '../utils/i18n';
import { VirtuePrism } from './VirtuePrism';

interface StatMaxerViewProps {
  lang: Language;
  weapons: Weapon[];
  armor: ArmorPiece[];
  talismans: Talisman[];
  excludedItems: Set<string>;
  selectedWeapon: Weapon | null;
  onOpenWeaponModal: () => void;
  linkedToAllocator: boolean;
  onLinkedToAllocatorChange: (linked: boolean) => void;
  allocatorBudgetBounds: EnvoyBudgetBounds;
  hasAllocatorPactNodes: boolean;
  totalPoints: number;
  extStats: VirtueSpread;
  minReqs: VirtueSpread;
  pactEnabled: boolean;
  onPactEnabledChange: (val: boolean) => void;
  onUpdateManualNumbers: (
    totalPoints: number,
    extStats: VirtueSpread,
    minReqs: VirtueSpread
  ) => void;
  onSaveResultPreset: (result: StatMaxerResult) => void;
  onApplyResultToAllocator: (result: StatMaxerResult) => void;
}

function getWikiUrl(name: string): string {
  return `https://wiki.avakot.org/wiki/${encodeURIComponent(name.replace(/ /g, '_'))}`;
}

interface StatusBadgeProps {
  status: BreakpointStatus;
  labels: {
    optimal: string;
    near: string;
    suboptimal: string;
  };
}

const StatusBadge: React.FC<StatusBadgeProps> = ({ status, labels }) => {
  if (status === 'optimal') {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md border border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 text-xs font-semibold whitespace-nowrap shrink-0">
        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
        <span>{labels.optimal}</span>
      </span>
    );
  }
  if (status === 'near') {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md border border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300 text-xs font-semibold whitespace-nowrap shrink-0">
        <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
        <span>{labels.near}</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md border border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-300 text-xs font-semibold whitespace-nowrap shrink-0">
      <XCircle className="w-3.5 h-3.5 shrink-0" />
      <span>{labels.suboptimal}</span>
    </span>
  );
};

export const StatMaxerView: React.FC<StatMaxerViewProps> = ({
  lang,
  weapons,
  armor,
  talismans,
  excludedItems,
  selectedWeapon,
  onOpenWeaponModal,
  linkedToAllocator,
  onLinkedToAllocatorChange,
  allocatorBudgetBounds,
  hasAllocatorPactNodes,
  totalPoints,
  extStats,
  minReqs,
  pactEnabled,
  onPactEnabledChange,
  onUpdateManualNumbers,
  onSaveResultPreset,
  onApplyResultToAllocator
}) => {
  const t = COPY[lang];

  const [manualEdit, setManualEdit] = useState(true);
  const [targetObjective, setTargetObjective] =
    useState<MaxerTargetObjective>('armor');
  const [talismanEnabled, setTalismanEnabled] = useState(true);
  const [pactPoints, setPactPoints] = useState(6);
  const [pactPref, setPactPref] = useState<PactPreference>('minimize');
  const [skews, setSkews] = useState<DefenseSkews>({
    physical: 1,
    magick: 1,
    stability: 1
  });

  const [isRunning, setIsRunning] = useState(false);
  const [progress, setProgress] = useState(0);
  const [hasRun, setHasRun] = useState(false);
  const [result, setResult] = useState<StatMaxerResult | null>(null);
  const [savedFlash, setSavedFlash] = useState(false);

  const runTokenRef = useRef(0);

  useEffect(() => {
    return () => {
      runTokenRef.current += 1;
    };
  }, []);

  const breakpoints = useMemo(
    () => (result ? evaluateBuildBreakpoints(result) : null),
    [result]
  );

  const badgeLabels = {
    optimal: t.maxer.statusOptimal,
    near: t.maxer.statusNear,
    suboptimal: t.maxer.statusSuboptimal
  };

  const handleRunOptimizer = () => {
    if (!selectedWeapon) {
      onOpenWeaponModal();
      return;
    }

    const token = ++runTokenRef.current;
    setIsRunning(true);
    setProgress(0);
    setHasRun(true);

    const allowedArmor = armor.filter((p) => !excludedItems.has(p.name));
    const allowedWeapons = weapons.filter((w) => !excludedItems.has(w.name));
    const allowedTalismans: Talisman[] = [
      {
        name: 'None',
        slot: 'Talisman',
        set: 'None',
        rarity: 'Common',
        stats: { courage: 0, spirit: 0, grace: 0 }
      }
    ];
    if (talismanEnabled) {
      talismans
        .filter((tl) => !excludedItems.has(tl.name))
        .forEach((tl) => allowedTalismans.push(tl));
    }

    setTimeout(() => {
      solveStatMaxerAsync(
        {
          totalPoints: Math.min(MAX_MAXER_TOTAL_POINTS, Math.max(3, totalPoints)),
          minReqs: {
            courage: Math.max(1, minReqs.courage),
            spirit: Math.max(1, minReqs.spirit),
            grace: Math.max(1, minReqs.grace)
          },
          extStats,
          targetObjective,
          weapon: selectedWeapon,
          allowedTalismans,
          allowedArmor,
          allowedWeapons,
          skews,
          joineryEnabled: true,
          pactEnabled,
          availablePactPoints: Math.min(MAX_PACT_POINTS, Math.max(0, pactPoints)),
          pactPref
        },
        (pct) => {
          if (runTokenRef.current === token) setProgress(pct);
        },
        (res) => {
          if (runTokenRef.current === token) {
            setResult(res);
            setIsRunning(false);
          }
        },
        () => runTokenRef.current !== token
      );
    }, 20);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-display font-bold tracking-tight text-slate-900 dark:text-slate-100">
          {t.maxer.title}
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400 max-w-2xl">
          {t.maxer.subtitle}
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Controls */}
        <aside className="lg:col-span-4 space-y-5 bg-white dark:bg-[#111720] border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <div>
            <div className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-1.5">
              {t.maxer.targetWeapon}
            </div>
            <div className="p-3.5 rounded-lg bg-slate-50 dark:bg-[#0B0F14] border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="font-medium text-sm text-slate-900 dark:text-slate-100 truncate">
                  {selectedWeapon ? selectedWeapon.name : '—'}
                </div>
                {selectedWeapon && (
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    {selectedWeapon.type} · Base {selectedWeapon.maxAttack} · Cap{' '}
                    {selectedWeapon.damageCap}
                    {selectedWeapon.patch
                      ? ` · ${selectedWeapon.patch}${
                          selectedWeapon.event ? ` (${selectedWeapon.event})` : ''
                        }`
                      : ''}
                  </div>
                )}
              </div>
              <button
                type="button"
                onClick={onOpenWeaponModal}
                className="px-3 py-1.5 text-xs font-semibold rounded-md bg-slate-900 dark:bg-slate-800 text-white hover:bg-slate-800 dark:hover:bg-slate-700 transition-colors whitespace-nowrap shrink-0"
              >
                {t.maxer.chooseWeapon}
              </button>
            </div>
          </div>

          <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-3">
            {/* Link to Allocator Switch */}
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-sm font-medium text-slate-900 dark:text-slate-100">
                <Link2 className="w-3.5 h-3.5 text-[#9A7026] dark:text-[#C89B4B]" />
                <span>{t.maxer.linkedToAllocator}</span>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={linkedToAllocator}
                onClick={() => onLinkedToAllocatorChange(!linkedToAllocator)}
                className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-[#C89B4B] ${
                  linkedToAllocator
                    ? 'bg-[#9A7026] dark:bg-[#C89B4B]'
                    : 'bg-slate-300 dark:bg-slate-700'
                }`}
              >
                <span
                  className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow-xs transition-transform ${
                    linkedToAllocator ? 'translate-x-4.5' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>

            {linkedToAllocator ? (
              <div className="space-y-3 text-xs">
                <p className="text-slate-500 dark:text-slate-400 leading-relaxed">
                  {t.maxer.linkedHint}
                </p>

                <div className="py-2.5 border-y border-slate-200 dark:border-slate-800 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-600 dark:text-slate-400">
                      {t.allocator.envoyLevel}
                    </span>
                    <span className="font-mono-tabular font-semibold text-slate-900 dark:text-slate-100">
                      Lv. {allocatorBudgetBounds.envoyLevel} · {totalPoints}{' '}
                      {t.allocator.prismPool}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-600 dark:text-slate-400">
                      {t.maxer.guaranteedMin}
                    </span>
                    <span className="font-mono-tabular font-semibold text-[#9A7026] dark:text-[#C89B4B]">
                      {allocatorBudgetBounds.minVirtues.courage}C /{' '}
                      {allocatorBudgetBounds.minVirtues.spirit}S /{' '}
                      {allocatorBudgetBounds.minVirtues.grace}G
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500 dark:text-slate-400">
                      {t.allocator.maxSpendable}
                    </span>
                    <span className="font-mono-tabular text-slate-700 dark:text-slate-300">
                      {allocatorBudgetBounds.maxTotalCombined} pts
                    </span>
                  </div>
                </div>

                <div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 mb-1.5">
                    {t.maxer.minReqs}
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    {(['courage', 'spirit', 'grace'] as const).map((k) => {
                      const floor = allocatorBudgetBounds.minVirtues[k];
                      return (
                        <div key={k}>
                          <label className="block text-[11px] text-slate-500 mb-0.5">
                            {t[k]}
                          </label>
                          <input
                            type="number"
                            min={floor}
                            value={Math.max(floor, minReqs[k])}
                            onChange={(e) =>
                              onUpdateManualNumbers(totalPoints, extStats, {
                                ...minReqs,
                                [k]: Math.max(
                                  floor,
                                  parseInt(e.target.value, 10) || floor
                                )
                              })
                            }
                            className="w-full px-2 py-1 text-xs font-mono-tabular rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0B0F14]"
                          />
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            ) : (
              <>
                <div className="flex items-center justify-between">
                  <label
                    htmlFor="maxer-total-pts"
                    className="text-sm font-medium text-slate-800 dark:text-slate-200"
                  >
                    {t.maxer.totalPoints}
                  </label>
                  <label className="inline-flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={manualEdit}
                      onChange={(e) => setManualEdit(e.target.checked)}
                      className="rounded accent-[#C89B4B]"
                    />
                    <span>{t.maxer.manualEdit}</span>
                  </label>
                </div>

                <input
                  id="maxer-total-pts"
                  type="number"
                  min={3}
                  max={MAX_MAXER_TOTAL_POINTS}
                  readOnly={!manualEdit}
                  value={totalPoints}
                  onChange={(e) =>
                    onUpdateManualNumbers(
                      Math.min(
                        MAX_MAXER_TOTAL_POINTS,
                        Math.max(0, parseInt(e.target.value, 10) || 0)
                      ),
                      extStats,
                      minReqs
                    )
                  }
                  className={`w-full px-3 py-2 text-sm font-mono-tabular rounded-lg border border-slate-300 dark:border-slate-700 ${
                    manualEdit
                      ? 'bg-slate-50 dark:bg-[#0B0F14] text-slate-900 dark:text-slate-100'
                      : 'bg-slate-100 dark:bg-[#0E131B] text-slate-500 cursor-not-allowed'
                  }`}
                />

                {manualEdit && (
                  <div className="space-y-3 pt-1">
                    <div>
                      <div className="text-xs text-slate-500 dark:text-slate-400 mb-1.5">
                        {t.maxer.externalBuffs}
                      </div>
                      <div className="grid grid-cols-3 gap-2">
                        {(['courage', 'spirit', 'grace'] as const).map((k) => (
                          <div key={k}>
                            <label className="block text-[11px] text-slate-500 mb-0.5">
                              {t[k]}
                            </label>
                            <input
                              type="number"
                              min={0}
                              value={extStats[k]}
                              onChange={(e) =>
                                onUpdateManualNumbers(
                                  totalPoints,
                                  {
                                    ...extStats,
                                    [k]: parseInt(e.target.value, 10) || 0
                                  },
                                  minReqs
                                )
                              }
                              className="w-full px-2 py-1 text-xs font-mono-tabular rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0B0F14]"
                            />
                          </div>
                        ))}
                      </div>
                    </div>

                    <div>
                      <div className="text-xs text-slate-500 dark:text-slate-400 mb-1.5">
                        {t.maxer.minReqs}
                      </div>
                      <div className="grid grid-cols-3 gap-2">
                        {(['courage', 'spirit', 'grace'] as const).map((k) => (
                          <div key={k}>
                            <label className="block text-[11px] text-slate-500 mb-0.5">
                              {t[k]}
                            </label>
                            <input
                              type="number"
                              min={1}
                              value={minReqs[k]}
                              onChange={(e) =>
                                onUpdateManualNumbers(
                                  totalPoints,
                                  extStats,
                                  {
                                    ...minReqs,
                                    [k]: Math.max(
                                      1,
                                      parseInt(e.target.value, 10) || 1
                                    )
                                  }
                                )
                              }
                              className="w-full px-2 py-1 text-xs font-mono-tabular rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0B0F14]"
                            />
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>

          <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-3">
            <div>
              <label
                htmlFor="maxer-objective"
                className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1"
              >
                {t.maxer.targetObjective}
              </label>
              <select
                id="maxer-objective"
                value={targetObjective}
                onChange={(e) =>
                  setTargetObjective(e.target.value as MaxerTargetObjective)
                }
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0B0F14] text-slate-900 dark:text-slate-100"
              >
                <option value="armor">{t.maxer.objArmor}</option>
                <option value="courage">{t.maxer.objCourage}</option>
                <option value="spirit">{t.maxer.objSpirit}</option>
                <option value="grace">{t.maxer.objGrace}</option>
              </select>
            </div>

            {targetObjective === 'armor' && (
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    { key: 'physical', label: t.allocator.physical },
                    { key: 'magick', label: t.allocator.magick },
                    { key: 'stability', label: t.allocator.stability }
                  ] as const
                ).map((item) => (
                  <div key={item.key}>
                    <label className="block text-[11px] text-slate-500 mb-0.5">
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
                      className="w-full px-2 py-1 text-xs font-mono-tabular rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0B0F14]"
                    />
                  </div>
                ))}
              </div>
            )}

            <label className="flex items-center gap-2.5 text-sm text-slate-700 dark:text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={talismanEnabled}
                onChange={(e) => setTalismanEnabled(e.target.checked)}
                className="w-4 h-4 rounded accent-[#C89B4B]"
              />
              <span>{t.maxer.useTalismans}</span>
            </label>

            {linkedToAllocator && hasAllocatorPactNodes ? (
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {t.maxer.pactLockedNote}
              </p>
            ) : (
              <label className="flex items-center gap-2.5 text-sm text-slate-700 dark:text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={pactEnabled}
                  onChange={(e) => onPactEnabledChange(e.target.checked)}
                  className="w-4 h-4 rounded accent-[#C89B4B]"
                />
                <span>{t.maxer.usePactNodes}</span>
              </label>
            )}

            {pactEnabled && (
              <div className="grid grid-cols-2 gap-2.5 pt-1">
                <div>
                  <label className="block text-xs text-slate-500 mb-1">
                    {t.maxer.pactPoints}
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={MAX_PACT_POINTS}
                    value={pactPoints}
                    onChange={(e) =>
                      setPactPoints(
                        Math.min(
                          MAX_PACT_POINTS,
                          Math.max(0, parseInt(e.target.value, 10) || 0)
                        )
                      )
                    }
                    className="w-full px-2.5 py-1.5 text-sm font-mono-tabular rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0B0F14]"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-500 mb-1">
                    {t.maxer.pactPref}
                  </label>
                  <select
                    value={pactPref}
                    onChange={(e) =>
                      setPactPref(e.target.value as PactPreference)
                    }
                    className="w-full px-2 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0B0F14]"
                  >
                    <option value="minimize">{t.maxer.pactMin}</option>
                    <option value="maximize">{t.maxer.pactMax}</option>
                  </select>
                </div>
              </div>
            )}
          </div>

          <button
            type="button"
            disabled={isRunning}
            onClick={handleRunOptimizer}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-lg bg-[#9A7026] hover:bg-[#825D1D] dark:bg-[#C89B4B] dark:hover:bg-[#D4AA5B] text-white dark:text-slate-950 transition-colors disabled:opacity-60"
          >
            <Calculator className="w-4 h-4" />
            <span>
              {isRunning ? `${t.maxer.running} ${progress}%` : t.maxer.runOptimizer}
            </span>
          </button>

          {isRunning && (
            <div className="w-full h-1.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
              <div
                className="h-full bg-[#C89B4B] transition-all duration-150"
                style={{ width: `${progress}%` }}
              />
            </div>
          )}
        </aside>

        {/* Right Output */}
        <section className="lg:col-span-8">
          {!hasRun && !isRunning && (
            <div className="bg-white dark:bg-[#111720] border border-slate-200 dark:border-slate-800 rounded-xl p-10 text-center">
              <Crosshair className="w-10 h-10 mx-auto text-[#C89B4B] mb-3" />
              <h2 className="text-lg font-display font-semibold text-slate-900 dark:text-slate-100">
                {t.maxer.emptyTitle}
              </h2>
              <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto">
                {t.maxer.emptyDesc}
              </p>
            </div>
          )}

          {hasRun && !isRunning && !result && (
            <div className="bg-white dark:bg-[#111720] border border-red-300 dark:border-red-900/60 rounded-xl p-8 text-center">
              <h2 className="text-lg font-display font-semibold text-red-700 dark:text-red-400">
                {t.maxer.impossibleTitle}
              </h2>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                {t.maxer.impossibleDesc}
              </p>
            </div>
          )}

          {result && breakpoints && (
            <div className="space-y-6">
              {/* Header Summary & Allocation */}
              <div className="bg-white dark:bg-[#111720] border border-slate-200 dark:border-slate-800 rounded-xl p-5">
                <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
                  <div>
                    <div className="flex flex-wrap items-center gap-2.5">
                      <h2 className="text-xl font-display font-bold text-slate-900 dark:text-slate-100">
                        {result.weapon.name}
                      </h2>
                      <StatusBadge
                        status={breakpoints.overallStatus}
                        labels={badgeLabels}
                      />
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                      {result.optimalJoinery.tier > 0
                        ? result.optimalJoinery.name
                        : t.maxer.noJoinery}{' '}
                      · Cap {result.requiredDamageCap}
                      {result.weapon.patch
                        ? ` · ${result.weapon.patch}${
                            result.weapon.event ? ` (${result.weapon.event})` : ''
                          }`
                        : ''}
                    </p>
                  </div>

                  <div className="flex items-center gap-4">
                    <div className="text-right">
                      <div className="text-xs text-slate-500 dark:text-slate-400">
                        {t.allocator.dmg}
                      </div>
                      <div className="text-2xl font-mono-tabular font-bold text-[#9A7026] dark:text-[#C89B4B]">
                        {result.optimalJoinery.calc?.finalDamage || 0}
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onApplyResultToAllocator(result)}
                        className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-slate-300 dark:border-slate-700 hover:border-[#C89B4B]"
                      >
                        <ArrowLeft className="w-3.5 h-3.5 text-[#C89B4B]" />
                        <span>{t.maxer.applyToAllocator}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          onSaveResultPreset(result);
                          setSavedFlash(true);
                          setTimeout(() => setSavedFlash(false), 1600);
                        }}
                        className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-slate-300 dark:border-slate-700 hover:border-[#C89B4B]"
                      >
                        <BookmarkPlus className="w-3.5 h-3.5 text-[#C89B4B]" />
                        <span>{savedFlash ? '✓' : t.allocator.savePreset}</span>
                      </button>
                    </div>
                  </div>
                </div>

                {/* Stat Breakpoints Checklist */}
                <div className="py-3 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs">
                  <span
                    className={`inline-flex items-center gap-1.5 font-medium ${
                      result.hitDamageCap
                        ? 'text-emerald-700 dark:text-emerald-300'
                        : 'text-rose-700 dark:text-rose-300'
                    }`}
                  >
                    {result.hitDamageCap ? (
                      <Check className="w-3.5 h-3.5 shrink-0" />
                    ) : (
                      <X className="w-3.5 h-3.5 shrink-0" />
                    )}
                    <span>{t.maxer.bpDamageCap}:</span>
                    <span className="font-mono-tabular">
                      {result.optimalJoinery.calc?.finalDamage || 0}/
                      {result.requiredDamageCap}
                    </span>
                  </span>

                  <span
                    className={`inline-flex items-center gap-1.5 font-medium ${
                      breakpoints.lifeMet
                        ? 'text-emerald-700 dark:text-emerald-300'
                        : 'text-amber-700 dark:text-amber-300'
                    }`}
                  >
                    {breakpoints.lifeMet ? (
                      <Check className="w-3.5 h-3.5 shrink-0" />
                    ) : (
                      <X className="w-3.5 h-3.5 shrink-0" />
                    )}
                    <span>{t.maxer.bpLife}:</span>
                    <span className="font-mono-tabular">
                      {breakpoints.life} HP
                    </span>
                  </span>

                  <span
                    className={`inline-flex items-center gap-1.5 font-medium ${
                      breakpoints.gearTierMet
                        ? 'text-emerald-700 dark:text-emerald-300'
                        : 'text-amber-700 dark:text-amber-300'
                    }`}
                  >
                    {breakpoints.gearTierMet ? (
                      <Check className="w-3.5 h-3.5 shrink-0" />
                    ) : (
                      <X className="w-3.5 h-3.5 shrink-0" />
                    )}
                    <span>{t.maxer.bpGearTier}:</span>
                    <span className="font-mono-tabular">
                      {breakpoints.maxVirtue}
                    </span>
                  </span>

                  <span
                    className={`inline-flex items-center gap-1.5 font-medium ${
                      breakpoints.spiritCdrMet
                        ? 'text-emerald-700 dark:text-emerald-300'
                        : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    {breakpoints.spiritCdrMet && (
                      <Check className="w-3.5 h-3.5 shrink-0" />
                    )}
                    <span>{t.maxer.bpSpiritCdr}:</span>
                    <span className="font-mono-tabular">
                      {breakpoints.spiritCdrPct}%
                    </span>
                  </span>
                </div>

                <div className="mt-5 grid grid-cols-1 md:grid-cols-2 gap-6 items-center">
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-medium text-slate-500 dark:text-slate-400">
                        {t.maxer.optimalAllocation}
                      </span>
                      <span className="font-mono-tabular font-semibold text-[#9A7026] dark:text-[#C89B4B]">
                        {result.allocation.courage +
                          result.allocation.spirit +
                          result.allocation.grace +
                          result.extStats.courage +
                          result.extStats.spirit +
                          result.extStats.grace}{' '}
                        pts
                      </span>
                    </div>
                    <div className="grid grid-cols-3 gap-3">
                      {(
                        [
                          {
                            key: 'courage',
                            label: t.courage,
                            colorClass: 'text-[#C94440] dark:text-[#E57370]'
                          },
                          {
                            key: 'spirit',
                            label: t.spirit,
                            colorClass: 'text-[#218874] dark:text-[#4AD1B7]'
                          },
                          {
                            key: 'grace',
                            label: t.grace,
                            colorClass: 'text-[#3172C9] dark:text-[#70ADFA]'
                          }
                        ] as const
                      ).map(({ key, label, colorClass }) => {
                        const prismVal = result.allocation[key];
                        const fixedVal = result.extStats[key];
                        const envoyVal = prismVal + fixedVal;
                        return (
                          <div
                            key={key}
                            className="p-3 rounded-lg bg-slate-50 dark:bg-[#0B0F14] border border-slate-200 dark:border-slate-800"
                          >
                            <div className={`text-xs ${colorClass}`}>{label}</div>
                            <div className="text-xl font-mono-tabular font-bold mt-0.5">
                              {envoyVal}
                            </div>
                            <div className="text-[11px] font-mono-tabular text-slate-500 dark:text-slate-400 mt-0.5">
                              {prismVal} {t.allocator.prismPool}
                              {fixedVal > 0 ? ` + ${fixedVal} ${t.maxer.fixedShort}` : ''}
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    <div className="text-xs text-slate-600 dark:text-slate-400 space-y-1 pt-1">
                      <div>
                        <span className="font-medium text-slate-800 dark:text-slate-200">
                          {t.maxer.allocatorBonuses}:
                        </span>{' '}
                        <span className="font-mono-tabular">
                          +{result.extStats.courage}C / +{result.extStats.spirit}S / +
                          {result.extStats.grace}G
                        </span>
                      </div>
                      <div>
                        <span className="font-medium text-slate-800 dark:text-slate-200">
                          {t.maxer.talismanLabel}:
                        </span>{' '}
                        {result.talisman.name} (
                        {result.talisman.stats.courage}C /{' '}
                        {result.talisman.stats.spirit}S /{' '}
                        {result.talisman.stats.grace}G)
                        {result.talisman.patch
                          ? ` · ${result.talisman.patch}${
                              result.talisman.event ? ` (${result.talisman.event})` : ''
                            }`
                          : ''}
                      </div>
                      <div>
                        <span className="font-medium text-slate-800 dark:text-slate-200">
                          {t.maxer.pactNodesLabel}:
                        </span>{' '}
                        +{result.pact.courage}C / +{result.pact.spirit}S / +
                        {result.pact.grace}G ({t.maxer.costLabel} {result.pact.cost})
                      </div>
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center justify-between gap-2 text-xs mb-2">
                      <span className="font-medium text-slate-500 dark:text-slate-400">
                        {t.maxer.finalStats}
                      </span>
                      <span className="font-mono-tabular font-semibold text-slate-700 dark:text-slate-300">
                        {result.totalStats.courage +
                          result.totalStats.spirit +
                          result.totalStats.grace}{' '}
                        pts
                      </span>
                    </div>
                    <VirtuePrism stats={result.totalStats} lang={lang} />
                  </div>
                </div>
              </div>

              {/* Paired Secondary + Armor Trio */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="bg-white dark:bg-[#111720] border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-3">
                      <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-100">
                        <Sparkles className="w-4 h-4 text-[#C89B4B]" />
                        <span>{t.maxer.pairedSecondary}</span>
                      </div>
                      {breakpoints.paired && (
                        <StatusBadge
                          status={breakpoints.paired.status}
                          labels={badgeLabels}
                        />
                      )}
                    </div>
                    {result.pairedWeapon ? (
                      <div>
                        <a
                          href={getWikiUrl(result.pairedWeapon.weapon.name)}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1.5 text-base font-semibold text-slate-900 dark:text-slate-100 hover:text-[#C89B4B]"
                        >
                          <span>{result.pairedWeapon.weapon.name}</span>
                          <ExternalLink className="w-3.5 h-3.5 opacity-60" />
                        </a>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                          {result.pairedWeapon.weapon.type} ·{' '}
                          {result.pairedWeapon.joineryTier > 0
                            ? result.pairedWeapon.joineryName
                            : t.maxer.noJoinery}
                          {result.pairedWeapon.weapon.patch
                            ? ` · ${result.pairedWeapon.weapon.patch}${
                                result.pairedWeapon.weapon.event
                                  ? ` (${result.pairedWeapon.weapon.event})`
                                  : ''
                              }`
                            : ''}
                        </p>
                        <div className="mt-3 text-lg font-mono-tabular font-bold text-emerald-600 dark:text-emerald-400">
                          {result.pairedWeapon.calculated.finalDamage}{' '}
                          {t.allocator.dmg}
                        </div>
                      </div>
                    ) : (
                      <p className="text-xs text-slate-500">—</p>
                    )}
                  </div>

                  {result.pairedWeapon && breakpoints.paired && (
                    <div className="mt-3 pt-2.5 border-t border-slate-100 dark:border-slate-800/70 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs">
                      <span
                        className={`inline-flex items-center gap-1 font-medium ${
                          breakpoints.paired.hitCap
                            ? 'text-emerald-700 dark:text-emerald-300'
                            : breakpoints.paired.pctOfCap >= 90
                              ? 'text-amber-700 dark:text-amber-300'
                              : 'text-rose-700 dark:text-rose-300'
                        }`}
                      >
                        {breakpoints.paired.hitCap ? (
                          <Check className="w-3.5 h-3.5 shrink-0" />
                        ) : (
                          <X className="w-3.5 h-3.5 shrink-0" />
                        )}
                        <span>{t.maxer.bpDamageCap}:</span>
                        <span className="font-mono-tabular">
                          {result.pairedWeapon.calculated.finalDamage}/
                          {breakpoints.paired.cap} ({breakpoints.paired.pctOfCap}%)
                        </span>
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 font-medium ${
                          breakpoints.paired.reqsMet
                            ? 'text-emerald-700 dark:text-emerald-300'
                            : 'text-rose-700 dark:text-rose-300'
                        }`}
                      >
                        {breakpoints.paired.reqsMet ? (
                          <Check className="w-3.5 h-3.5 shrink-0" />
                        ) : (
                          <X className="w-3.5 h-3.5 shrink-0" />
                        )}
                        <span>{t.maxer.bpReqsMet}</span>
                      </span>
                    </div>
                  )}
                </div>

                <div className="bg-white dark:bg-[#111720] border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-3">
                      <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-100">
                        <SlidersHorizontal className="w-4 h-4 text-[#C89B4B]" />
                        <span>{t.allocator.bestArmorSet}</span>
                      </div>
                      <div className="flex items-center gap-2.5">
                        <StatusBadge
                          status={breakpoints.armor.status}
                          labels={badgeLabels}
                        />
                        <span className="text-sm font-mono-tabular font-bold text-[#9A7026] dark:text-[#C89B4B]">
                          {result.armor.total}
                        </span>
                      </div>
                    </div>

                    <div className="space-y-2 text-xs">
                      {(
                        [
                          { label: 'Helm', piece: result.armor.bestHelm },
                          { label: 'Cuirass', piece: result.armor.bestCuirass },
                          { label: 'Leggings', piece: result.armor.bestLeggings }
                        ] as const
                      ).map(({ label, piece }) => (
                        <div
                          key={label}
                          className="flex items-center justify-between py-1 border-b border-slate-100 dark:border-slate-800/70 last:border-0"
                        >
                          <div>
                            <span className="text-slate-400 mr-2">{label}</span>
                            <span className="font-medium text-slate-800 dark:text-slate-200">
                              {piece?.piece.name || '—'}
                            </span>
                          </div>
                          {piece && (
                            <span className="font-mono-tabular text-slate-600 dark:text-slate-400">
                              P{piece.calculated.physical} M
                              {piece.calculated.magick} S
                              {piece.calculated.stability}
                            </span>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="mt-3 pt-2.5 border-t border-slate-100 dark:border-slate-800/70 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs">
                    <span
                      className={`inline-flex items-center gap-1 font-medium ${
                        breakpoints.armor.allReqsMet
                          ? 'text-emerald-700 dark:text-emerald-300'
                          : 'text-rose-700 dark:text-rose-300'
                      }`}
                    >
                      {breakpoints.armor.allReqsMet ? (
                        <Check className="w-3.5 h-3.5 shrink-0" />
                      ) : (
                        <X className="w-3.5 h-3.5 shrink-0" />
                      )}
                      <span>{t.maxer.bpArmorReqs}:</span>
                      <span className="font-mono-tabular">
                        {breakpoints.armor.reqsMetCount}/
                        {breakpoints.armor.totalPieces}
                      </span>
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 font-medium ${
                        breakpoints.armor.defMet
                          ? 'text-emerald-700 dark:text-emerald-300'
                          : breakpoints.armor.rawTotal >= 60
                            ? 'text-amber-700 dark:text-amber-300'
                            : 'text-rose-700 dark:text-rose-300'
                      }`}
                    >
                      {breakpoints.armor.defMet ? (
                        <Check className="w-3.5 h-3.5 shrink-0" />
                      ) : (
                        <X className="w-3.5 h-3.5 shrink-0" />
                      )}
                      <span>{t.maxer.bpArmorDef}:</span>
                      <span className="font-mono-tabular">
                        {breakpoints.armor.rawTotal}/{breakpoints.armor.defTarget}
                      </span>
                    </span>
                  </div>
                </div>
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
