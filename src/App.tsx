import { useEffect, useMemo, useState } from 'react';
import armorData from './data/armor.json';
import { PACTS, RUNES } from './data/pactsAndRunes';
import talismansData from './data/talismans.json';
import weaponsData from './data/weapons.json';
import { AllocatorView } from './components/AllocatorView';
import { CompendiumView } from './components/CompendiumView';
import { ExclusionsView } from './components/ExclusionsView';
import {
  CustomItemModal,
  ExportModal,
  WeaponModal
} from './components/Modals';
import { StatMaxerView } from './components/StatMaxerView';
import { ActiveTab, TopBar } from './components/TopBar';
import { WorkspaceToolbar } from './components/WorkspaceToolbar';
import {
  ArmorPiece,
  EnvoyBudgetConfig,
  SavedBuildPreset,
  StatMaxerResult,
  Talisman,
  VirtueSpread,
  Weapon
} from './types/soulframe';
import {
  clampStatsToBudget,
  computeBudgetBounds,
  DEFAULT_ENVOY_BUDGET,
  reconcileStatsWithBudget
} from './utils/calculator';
import { Language } from './utils/i18n';

const STORAGE_KEYS = {
  theme: 'sf_theme_v2',
  lang: 'sf_lang_v3',
  exclusions: 'sf_exclusions_v2',
  customWeapons: 'sf_custom_weapons_v2',
  customTalismans: 'sf_custom_talismans_v2',
  presets: 'sf_presets_v2',
  envoyBudget: 'sf_envoy_budget_v2'
};

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('allocator');

  const [isDark, setIsDark] = useState<boolean>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.theme);
    return saved ? saved === 'dark' : true;
  });

  const [lang, setLang] = useState<Language>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.lang);
    return saved === 'pt' ? 'pt' : 'en';
  });

  const [envoyBudget, setEnvoyBudget] = useState<EnvoyBudgetConfig>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.envoyBudget);
      if (raw) {
        const parsed = JSON.parse(raw);
        return {
          envoyLevel: Math.max(1, Math.min(19, Number(parsed.envoyLevel) || 19)),
          quests: {
            wolf: parsed.quests?.wolf || 'none',
            bear: parsed.quests?.bear || 'none',
            inquisitor: parsed.quests?.inquisitor || parsed.quests?.stag || 'none'
          },
          pactNodes: {
            courage: Number(parsed.pactNodes?.courage) || 0,
            spirit: Number(parsed.pactNodes?.spirit) || 0,
            grace: Number(parsed.pactNodes?.grace) || 0
          },
          elixirs: {
            courage: Boolean(parsed.elixirs?.courage),
            spirit: Boolean(parsed.elixirs?.spirit),
            grace: Boolean(parsed.elixirs?.grace)
          }
        };
      }
    } catch {
      // ignore invalid storage
    }
    return DEFAULT_ENVOY_BUDGET;
  });

  const [stats, setStats] = useState<VirtueSpread>(() =>
    clampStatsToBudget({ courage: 15, spirit: 8, grace: 12 }, envoyBudget)
  );
  const [selectedPactId, setSelectedPactId] = useState<string>('ode-shrike');
  const [selectedRuneId, setSelectedRuneId] = useState<string>('crimsonfell');

  const [excludedItems, setExcludedItems] = useState<Set<string>>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.exclusions);
      return raw ? new Set(JSON.parse(raw)) : new Set();
    } catch {
      return new Set();
    }
  });

  const [customWeapons, setCustomWeapons] = useState<Weapon[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.customWeapons);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  const [customTalismans, setCustomTalismans] = useState<Talisman[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.customTalismans);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  const [presets, setPresets] = useState<SavedBuildPreset[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.presets);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  const allWeapons = useMemo<Weapon[]>(
    () => [...(weaponsData as Weapon[]), ...customWeapons],
    [customWeapons]
  );
  const allArmor = useMemo<ArmorPiece[]>(() => armorData as ArmorPiece[], []);
  const allTalismans = useMemo<Talisman[]>(
    () => [...(talismansData as Talisman[]), ...customTalismans],
    [customTalismans]
  );

  // Stat Maxer state
  const [selectedMaxerWeapon, setSelectedMaxerWeapon] = useState<Weapon | null>(
    () =>
      (weaponsData as Weapon[]).find((w) => w.name === 'Dhrullai') ||
      (weaponsData as Weapon[])[0] ||
      null
  );
  const [linkMaxerToAllocator, setLinkMaxerToAllocator] = useState(true);
  const [maxerTotalPoints, setMaxerTotalPoints] = useState(35);
  const [maxerExtStats, setMaxerExtStats] = useState<VirtueSpread>({
    courage: 0,
    spirit: 0,
    grace: 0
  });
  const [maxerMinReqs, setMaxerMinReqs] = useState<VirtueSpread>({
    courage: 1,
    spirit: 1,
    grace: 1
  });
  const [maxerPactEnabled, setMaxerPactEnabled] = useState(true);

  const budgetBounds = useMemo(
    () => computeBudgetBounds(envoyBudget),
    [envoyBudget]
  );

  const hasAllocatorPactNodes =
    envoyBudget.pactNodes.courage +
      envoyBudget.pactNodes.spirit +
      envoyBudget.pactNodes.grace >
    0;

  // Modals
  const [weaponModalOpen, setWeaponModalOpen] = useState(false);
  const [customModalOpen, setCustomModalOpen] = useState(false);
  const [exportModalOpen, setExportModalOpen] = useState(false);

  // Sync theme class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (isDark) root.classList.add('dark');
    else root.classList.remove('dark');
    localStorage.setItem(STORAGE_KEYS.theme, isDark ? 'dark' : 'light');
  }, [isDark]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.lang, lang);
    document.documentElement.lang = lang === 'pt' ? 'pt-BR' : 'en';
  }, [lang]);

  useEffect(() => {
    localStorage.setItem(
      STORAGE_KEYS.exclusions,
      JSON.stringify(Array.from(excludedItems))
    );
  }, [excludedItems]);

  useEffect(() => {
    localStorage.setItem(
      STORAGE_KEYS.customWeapons,
      JSON.stringify(customWeapons)
    );
  }, [customWeapons]);

  useEffect(() => {
    localStorage.setItem(
      STORAGE_KEYS.customTalismans,
      JSON.stringify(customTalismans)
    );
  }, [customTalismans]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.presets, JSON.stringify(presets));
  }, [presets]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.envoyBudget, JSON.stringify(envoyBudget));
  }, [envoyBudget]);

  // Load shared build from URL if present
  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const raw = params.get('build');
      if (raw) {
        const parsed = JSON.parse(atob(raw));
        if (parsed?.stats) setStats(parsed.stats);
        if (parsed?.pact) setSelectedPactId(parsed.pact);
        if (typeof parsed?.rune === 'string') setSelectedRuneId(parsed.rune);
      }
    } catch {
      // Ignore malformed share query
    }
  }, []);

  const toggleExclusion = (name: string) => {
    setExcludedItems((prev) => {
      const next = new Set(prev);
      if (next.has(name)) next.delete(name);
      else next.add(name);
      return next;
    });
  };

  const handleEnableAll = () => setExcludedItems(new Set());
  const handleDisableAll = () => {
    const next = new Set<string>();
    allWeapons.forEach((w) => next.add(w.name));
    allArmor.forEach((a) => next.add(a.name));
    allTalismans.forEach((t) => next.add(t.name));
    setExcludedItems(next);
  };

  const handleEnvoyBudgetChange = (nextBudget: EnvoyBudgetConfig) => {
    setStats((prevStats) =>
      reconcileStatsWithBudget(prevStats, envoyBudget, nextBudget)
    );
    setEnvoyBudget(nextBudget);
  };

  const handleSyncBudgetToMaxer = () => {
    setLinkMaxerToAllocator(true);
    setActiveTab('maxer');
  };

  const handleApplyMaxerResultToAllocator = (result: StatMaxerResult) => {
    const nextPactNodes =
      !hasAllocatorPactNodes && result.pact.cost > 0
        ? {
            courage: result.pact.courage,
            spirit: result.pact.spirit,
            grace: result.pact.grace
          }
        : envoyBudget.pactNodes;

    const nextBudget: EnvoyBudgetConfig = {
      ...envoyBudget,
      pactNodes: nextPactNodes
    };
    const nextBounds = computeBudgetBounds(nextBudget);
    const nextStats = clampStatsToBudget(
      {
        courage: result.allocation.courage + nextBounds.fixedBonus.courage,
        spirit: result.allocation.spirit + nextBounds.fixedBonus.spirit,
        grace: result.allocation.grace + nextBounds.fixedBonus.grace
      },
      nextBudget
    );
    setEnvoyBudget(nextBudget);
    setStats(nextStats);
    setActiveTab('allocator');
  };

  const handleSendToMaxer = (weapon: Weapon) => {
    setSelectedMaxerWeapon(weapon);
    setActiveTab('maxer');
  };

  const handleSaveAllocatorPreset = (name: string) => {
    const newPreset: SavedBuildPreset = {
      id: `${Date.now()}`,
      name,
      createdAt: new Date().toISOString(),
      mode: 'allocator',
      virtues: { ...stats },
      pactId: selectedPactId,
      runeName: selectedRuneId
    };
    setPresets((prev) => [newPreset, ...prev]);
  };

  const handleSaveMaxerPreset = (result: StatMaxerResult) => {
    const newPreset: SavedBuildPreset = {
      id: `${Date.now()}`,
      name: `${result.weapon.name} (${result.totalStats.courage}C/${result.totalStats.spirit}S/${result.totalStats.grace}G)`,
      createdAt: new Date().toISOString(),
      mode: 'maxer',
      virtues: { ...result.totalStats },
      weaponName: result.weapon.name,
      talismanName: result.talisman.name
    };
    setPresets((prev) => [newPreset, ...prev]);
  };

  const handleLoadPreset = (preset: SavedBuildPreset) => {
    setStats(preset.virtues);
    if (preset.pactId) setSelectedPactId(preset.pactId);
    if (typeof preset.runeName === 'string') setSelectedRuneId(preset.runeName);
    if (preset.weaponName) {
      const found = allWeapons.find((w) => w.name === preset.weaponName);
      if (found) setSelectedMaxerWeapon(found);
    }
    setActiveTab('allocator');
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-[#0B0F14] text-slate-900 dark:text-slate-100">
      <TopBar
        activeTab={activeTab}
        onTabChange={setActiveTab}
        lang={lang}
        onOpenExportModal={() => setExportModalOpen(true)}
      />

      <WorkspaceToolbar
        lang={lang}
        onLangChange={setLang}
        isDark={isDark}
        onToggleTheme={() => setIsDark((d) => !d)}
        counts={{
          weapons: allWeapons.length,
          armor: allArmor.length,
          talismans: allTalismans.length,
          pacts: PACTS.length,
          runes: RUNES.length
        }}
        onOpenCustomModal={() => setCustomModalOpen(true)}
      />

      <main className="flex-1 max-w-[1360px] w-full mx-auto px-4 sm:px-6 py-7">
        {activeTab === 'allocator' && (
          <AllocatorView
            lang={lang}
            weapons={allWeapons}
            armor={allArmor}
            excludedItems={excludedItems}
            stats={stats}
            onStatsChange={setStats}
            envoyBudget={envoyBudget}
            onEnvoyBudgetChange={handleEnvoyBudgetChange}
            onSyncBudgetToMaxer={handleSyncBudgetToMaxer}
            selectedPactId={selectedPactId}
            onSelectPactId={setSelectedPactId}
            selectedRuneId={selectedRuneId}
            onSelectRuneId={setSelectedRuneId}
            onSavePreset={handleSaveAllocatorPreset}
            onSendToMaxer={handleSendToMaxer}
          />
        )}

        {activeTab === 'maxer' && (
          <StatMaxerView
            lang={lang}
            weapons={allWeapons}
            armor={allArmor}
            talismans={allTalismans}
            excludedItems={excludedItems}
            selectedWeapon={selectedMaxerWeapon}
            onOpenWeaponModal={() => setWeaponModalOpen(true)}
            linkedToAllocator={linkMaxerToAllocator}
            onLinkedToAllocatorChange={(linked) => {
              if (!linked) {
                setMaxerTotalPoints(budgetBounds.prismLimit);
                setMaxerExtStats(budgetBounds.fixedBonus);
                setMaxerMinReqs({
                  courage: Math.max(budgetBounds.minVirtues.courage, maxerMinReqs.courage),
                  spirit: Math.max(budgetBounds.minVirtues.spirit, maxerMinReqs.spirit),
                  grace: Math.max(budgetBounds.minVirtues.grace, maxerMinReqs.grace)
                });
              }
              setLinkMaxerToAllocator(linked);
            }}
            allocatorBudgetBounds={budgetBounds}
            hasAllocatorPactNodes={hasAllocatorPactNodes}
            totalPoints={
              linkMaxerToAllocator ? budgetBounds.prismLimit : maxerTotalPoints
            }
            extStats={
              linkMaxerToAllocator ? budgetBounds.fixedBonus : maxerExtStats
            }
            minReqs={
              linkMaxerToAllocator
                ? {
                    courage: Math.max(
                      budgetBounds.minVirtues.courage,
                      maxerMinReqs.courage
                    ),
                    spirit: Math.max(
                      budgetBounds.minVirtues.spirit,
                      maxerMinReqs.spirit
                    ),
                    grace: Math.max(
                      budgetBounds.minVirtues.grace,
                      maxerMinReqs.grace
                    )
                  }
                : maxerMinReqs
            }
            pactEnabled={
              linkMaxerToAllocator && hasAllocatorPactNodes
                ? false
                : maxerPactEnabled
            }
            onPactEnabledChange={setMaxerPactEnabled}
            onUpdateManualNumbers={(pts, ext, mins) => {
              setMaxerTotalPoints(pts);
              setMaxerExtStats(ext);
              setMaxerMinReqs(mins);
            }}
            onSaveResultPreset={handleSaveMaxerPreset}
            onApplyResultToAllocator={handleApplyMaxerResultToAllocator}
          />
        )}

        {activeTab === 'compendium' && (
          <CompendiumView
            lang={lang}
            weapons={allWeapons}
            armor={allArmor}
            talismans={allTalismans}
            onSendToMaxer={handleSendToMaxer}
          />
        )}

        {activeTab === 'exclusions' && (
          <ExclusionsView
            lang={lang}
            weapons={allWeapons}
            armor={allArmor}
            talismans={allTalismans}
            excludedItems={excludedItems}
            onToggleItem={toggleExclusion}
            onEnableAll={handleEnableAll}
            onDisableAll={handleDisableAll}
          />
        )}
      </main>

      <footer className="border-t border-slate-200 dark:border-slate-800/80 py-5 px-4 sm:px-6 text-xs text-slate-500 dark:text-slate-400">
        <div className="max-w-[1360px] mx-auto flex flex-wrap items-center justify-between gap-3">
          <span>
            Soulframe Gear Optimizer · Preludes 17 (Verse of the Veilands)
          </span>
          <div className="flex items-center gap-4">
            <a
              href="https://github.com/raphaelbusch/soulframe-gear-optimizer"
              target="_blank"
              rel="noreferrer"
              className="hover:text-slate-800 dark:hover:text-slate-200"
            >
              GitHub Fork
            </a>
            <a
              href="https://wiki.avakot.org/"
              target="_blank"
              rel="noreferrer"
              className="hover:text-slate-800 dark:hover:text-slate-200"
            >
              Avakot Wiki
            </a>
          </div>
        </div>
      </footer>

      <WeaponModal
        open={weaponModalOpen}
        onClose={() => setWeaponModalOpen(false)}
        weapons={allWeapons}
        excludedItems={excludedItems}
        selectedWeapon={selectedMaxerWeapon}
        onSelect={setSelectedMaxerWeapon}
        lang={lang}
      />

      <CustomItemModal
        open={customModalOpen}
        onClose={() => setCustomModalOpen(false)}
        lang={lang}
        customWeapons={customWeapons}
        customArmor={[]}
        customTalismans={customTalismans}
        onAddWeapon={(w) => setCustomWeapons((prev) => [...prev, w])}
        onDeleteCustomWeapon={(name) =>
          setCustomWeapons((prev) => prev.filter((w) => w.name !== name))
        }
        onAddTalisman={(t) => setCustomTalismans((prev) => [...prev, t])}
        onDeleteCustomTalisman={(name) =>
          setCustomTalismans((prev) => prev.filter((t) => t.name !== name))
        }
      />

      <ExportModal
        open={exportModalOpen}
        onClose={() => setExportModalOpen(false)}
        lang={lang}
        currentStats={stats}
        selectedPactId={selectedPactId}
        selectedRuneId={selectedRuneId}
        presets={presets}
        onLoadPreset={handleLoadPreset}
        onDeletePreset={(id) =>
          setPresets((prev) => prev.filter((p) => p.id !== id))
        }
      />
    </div>
  );
}
