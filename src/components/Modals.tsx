import React, { useMemo, useState } from 'react';
import { Check, Copy, Plus, Search, Trash2, X } from 'lucide-react';
import {
  ArmorPiece,
  SavedBuildPreset,
  Talisman,
  VirtueSpread,
  Weapon,
  WeaponSlot
} from '../types/soulframe';
import { COPY, Language } from '../utils/i18n';

interface WeaponModalProps {
  open: boolean;
  onClose: () => void;
  weapons: Weapon[];
  excludedItems: Set<string>;
  selectedWeapon: Weapon | null;
  onSelect: (weapon: Weapon) => void;
  lang: Language;
}

export const WeaponModal: React.FC<WeaponModalProps> = ({
  open,
  onClose,
  weapons,
  excludedItems,
  selectedWeapon,
  onSelect,
  lang
}) => {
  const [search, setSearch] = useState('');
  const [slotFilter, setSlotFilter] = useState<'all' | WeaponSlot>('all');
  const [classFilter, setClassFilter] = useState('all');

  const classes = useMemo(() => {
    const s = new Set<string>();
    weapons.forEach((w) => s.add(w.type));
    return Array.from(s).sort();
  }, [weapons]);

  const filtered = useMemo(() => {
    const q = search.toLowerCase().trim();
    return weapons
      .filter((w) => !excludedItems.has(w.name))
      .filter((w) => slotFilter === 'all' || w.slot === slotFilter)
      .filter((w) => classFilter === 'all' || w.type === classFilter)
      .filter(
        (w) =>
          !q ||
          w.name.toLowerCase().includes(q) ||
          w.type.toLowerCase().includes(q) ||
          (w.patch || '').toLowerCase().includes(q) ||
          (w.event || '').toLowerCase().includes(q)
      )
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [weapons, excludedItems, slotFilter, classFilter, search]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="w-full max-w-3xl max-h-[85vh] bg-white dark:bg-[#111720] border border-slate-200 dark:border-slate-800 rounded-xl flex flex-col overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <h2 className="text-lg font-display font-bold">
            {lang === 'pt' ? 'Selecionar Arma Alvo' : 'Select Target Weapon'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-md hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap gap-3">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={COPY[lang].compendium.searchPlaceholder}
              className="w-full pl-9 pr-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0B0F14]"
            />
          </div>
          <select
            value={slotFilter}
            onChange={(e) =>
              setSlotFilter(e.target.value as 'all' | WeaponSlot)
            }
            className="px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0B0F14]"
          >
            <option value="all">
              {lang === 'pt' ? 'Todos os Slots' : 'All Slots'}
            </option>
            <option value="Weapon">Primary (Weapon)</option>
            <option value="Sidearm">Sidearm</option>
          </select>
          <select
            value={classFilter}
            onChange={(e) => setClassFilter(e.target.value)}
            className="px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0B0F14]"
          >
            <option value="all">
              {lang === 'pt' ? 'Todas as Classes' : 'All Classes'}
            </option>
            {classes.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>

        <div className="p-4 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-3">
          {filtered.map((w) => {
            const active = selectedWeapon?.name === w.name;
            return (
              <button
                key={w.name}
                type="button"
                onClick={() => {
                  onSelect(w);
                  onClose();
                }}
                className={`text-left p-3.5 rounded-lg border transition-colors ${
                  active
                    ? 'border-[#C89B4B] bg-[#C89B4B]/10'
                    : 'border-slate-200 dark:border-slate-800 hover:border-slate-400 dark:hover:border-slate-600 bg-slate-50 dark:bg-[#0D1219]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-sm">{w.name}</span>
                  {w.patch && (
                    <span className="text-[11px] font-semibold text-[#9A7026] dark:text-[#C89B4B]">
                      {w.patch}
                      {w.event ? ` · ${w.event}` : ''}
                    </span>
                  )}
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  {w.slot} · {w.type}
                </div>
                <div className="mt-2 text-xs font-mono-tabular text-slate-700 dark:text-slate-300">
                  Max {w.maxAttack} · Cap {w.damageCap} · Req{' '}
                  {w.requirements.courage}C/{w.requirements.spirit}S/
                  {w.requirements.grace}G
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};

interface CustomItemModalProps {
  open: boolean;
  onClose: () => void;
  lang: Language;
  customWeapons: Weapon[];
  customArmor: ArmorPiece[];
  customTalismans: Talisman[];
  onAddWeapon: (w: Weapon) => void;
  onDeleteCustomWeapon: (name: string) => void;
  onAddTalisman: (t: Talisman) => void;
  onDeleteCustomTalisman: (name: string) => void;
}

export const CustomItemModal: React.FC<CustomItemModalProps> = ({
  open,
  onClose,
  lang,
  customWeapons,
  customTalismans,
  onAddWeapon,
  onDeleteCustomWeapon,
  onAddTalisman,
  onDeleteCustomTalisman
}) => {
  const [kind, setKind] = useState<'weapon' | 'talisman'>('weapon');
  const [name, setName] = useState('');
  const [slot, setSlot] = useState<WeaponSlot>('Weapon');
  const [wType, setWType] = useState('Short Blade');
  const [reqC, setReqC] = useState(0);
  const [reqS, setReqS] = useState(0);
  const [reqG, setReqG] = useState(0);
  const [attC, setAttC] = useState(2);
  const [attS, setAttS] = useState(0);
  const [attG, setAttG] = useState(2);
  const [maxAttack, setMaxAttack] = useState(90);
  const [damageCap, setDamageCap] = useState(220);

  if (!open) return null;

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    if (kind === 'weapon') {
      onAddWeapon({
        name: name.trim(),
        slot,
        type: wType,
        moveset: 'Custom',
        patch: 'Custom',
        isCustom: true,
        requirements: { courage: reqC, spirit: reqS, grace: reqG },
        attunement: { courage: attC, spirit: attS, grace: attG },
        baseAttack: Math.max(10, Math.round(maxAttack * 0.5)),
        maxAttack,
        damageCap
      });
    } else {
      onAddTalisman({
        name: name.trim(),
        slot: 'Talisman',
        set: 'Custom',
        rarity: 'Rare',
        patch: 'Custom',
        isCustom: true,
        stats: { courage: attC, spirit: attS, grace: attG }
      });
    }
    setName('');
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="w-full max-w-xl max-h-[88vh] bg-white dark:bg-[#111720] border border-slate-200 dark:border-slate-800 rounded-xl flex flex-col overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <h2 className="text-lg font-display font-bold">
            {lang === 'pt'
              ? 'Adicionar / Gerenciar Itens Customizados'
              : 'Add / Manage Custom Items'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-md hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleAdd} className="p-5 space-y-4 overflow-y-auto text-sm">
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setKind('weapon')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md border ${
                kind === 'weapon'
                  ? 'border-[#C89B4B] bg-[#C89B4B]/15 text-[#9A7026] dark:text-[#E2BA6C]'
                  : 'border-slate-300 dark:border-slate-700'
              }`}
            >
              {lang === 'pt' ? 'Nova Arma' : 'New Weapon'}
            </button>
            <button
              type="button"
              onClick={() => setKind('talisman')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md border ${
                kind === 'talisman'
                  ? 'border-[#C89B4B] bg-[#C89B4B]/15 text-[#9A7026] dark:text-[#E2BA6C]'
                  : 'border-slate-300 dark:border-slate-700'
              }`}
            >
              {lang === 'pt' ? 'Novo Talismã' : 'New Talisman'}
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-slate-500 mb-1">
                {lang === 'pt' ? 'Nome' : 'Name'}
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={lang === 'pt' ? 'Ex: Novo Item P17+' : 'e.g. New P17+ Item'}
                className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0B0F14]"
              />
            </div>

            {kind === 'weapon' && (
              <>
                <div>
                  <label className="block text-xs text-slate-500 mb-1">
                    {lang === 'pt' ? 'Slot & Classe' : 'Slot & Class'}
                  </label>
                  <div className="flex gap-2">
                    <select
                      value={slot}
                      onChange={(e) => setSlot(e.target.value as WeaponSlot)}
                      className="w-1/2 px-2 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0B0F14]"
                    >
                      <option value="Weapon">Weapon</option>
                      <option value="Sidearm">Sidearm</option>
                    </select>
                    <input
                      type="text"
                      value={wType}
                      onChange={(e) => setWType(e.target.value)}
                      className="w-1/2 px-2 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0B0F14]"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs text-slate-500 mb-1">
                    {lang === 'pt' ? 'Ataque Máx. (Nv. 30)' : 'Max Attack (Lv. 30)'}
                  </label>
                  <input
                    type="number"
                    value={maxAttack}
                    onChange={(e) =>
                      setMaxAttack(parseInt(e.target.value, 10) || 0)
                    }
                    className="w-full px-3 py-1.5 text-xs font-mono-tabular rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0B0F14]"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-500 mb-1">
                    Damage Cap
                  </label>
                  <input
                    type="number"
                    value={damageCap}
                    onChange={(e) =>
                      setDamageCap(parseInt(e.target.value, 10) || 0)
                    }
                    className="w-full px-3 py-1.5 text-xs font-mono-tabular rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0B0F14]"
                  />
                </div>
              </>
            )}
          </div>

          {kind === 'weapon' && (
            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="block text-[11px] text-slate-500 mb-0.5">
                  Req C
                </label>
                <input
                  type="number"
                  min={0}
                  value={reqC}
                  onChange={(e) => setReqC(parseInt(e.target.value, 10) || 0)}
                  className="w-full px-2 py-1 text-xs font-mono-tabular rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0B0F14]"
                />
              </div>
              <div>
                <label className="block text-[11px] text-slate-500 mb-0.5">
                  Req S
                </label>
                <input
                  type="number"
                  min={0}
                  value={reqS}
                  onChange={(e) => setReqS(parseInt(e.target.value, 10) || 0)}
                  className="w-full px-2 py-1 text-xs font-mono-tabular rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0B0F14]"
                />
              </div>
              <div>
                <label className="block text-[11px] text-slate-500 mb-0.5">
                  Req G
                </label>
                <input
                  type="number"
                  min={0}
                  value={reqG}
                  onChange={(e) => setReqG(parseInt(e.target.value, 10) || 0)}
                  className="w-full px-2 py-1 text-xs font-mono-tabular rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0B0F14]"
                />
              </div>
            </div>
          )}

          <div className="grid grid-cols-3 gap-2">
            <div>
              <label className="block text-[11px] text-slate-500 mb-0.5">
                {kind === 'weapon' ? 'Attunement Pips C' : '+Courage'}
              </label>
              <input
                type="number"
                min={0}
                value={attC}
                onChange={(e) => setAttC(parseInt(e.target.value, 10) || 0)}
                className="w-full px-2 py-1 text-xs font-mono-tabular rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0B0F14]"
              />
            </div>
            <div>
              <label className="block text-[11px] text-slate-500 mb-0.5">
                {kind === 'weapon' ? 'Attunement Pips S' : '+Spirit'}
              </label>
              <input
                type="number"
                min={0}
                value={attS}
                onChange={(e) => setAttS(parseInt(e.target.value, 10) || 0)}
                className="w-full px-2 py-1 text-xs font-mono-tabular rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0B0F14]"
              />
            </div>
            <div>
              <label className="block text-[11px] text-slate-500 mb-0.5">
                {kind === 'weapon' ? 'Attunement Pips G' : '+Grace'}
              </label>
              <input
                type="number"
                min={0}
                value={attG}
                onChange={(e) => setAttG(parseInt(e.target.value, 10) || 0)}
                className="w-full px-2 py-1 text-xs font-mono-tabular rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0B0F14]"
              />
            </div>
          </div>

          <button
            type="submit"
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-[#9A7026] dark:bg-[#C89B4B] text-white dark:text-slate-950"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{lang === 'pt' ? 'Adicionar Item' : 'Add Item'}</span>
          </button>

          {(customWeapons.length > 0 || customTalismans.length > 0) && (
            <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-2">
              <div className="text-xs font-medium text-slate-500">
                {lang === 'pt' ? 'Itens Salvos Localmente' : 'Saved Custom Items'}
              </div>
              {customWeapons.map((w) => (
                <div
                  key={w.name}
                  className="flex items-center justify-between text-xs py-1"
                >
                  <span>
                    {w.name} ({w.type}, Cap {w.damageCap})
                  </span>
                  <button
                    type="button"
                    onClick={() => onDeleteCustomWeapon(w.name)}
                    className="text-red-500 hover:text-red-400"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
              {customTalismans.map((tl) => (
                <div
                  key={tl.name}
                  className="flex items-center justify-between text-xs py-1"
                >
                  <span>
                    {tl.name} (+{tl.stats.courage}C / +{tl.stats.spirit}S / +
                    {tl.stats.grace}G)
                  </span>
                  <button
                    type="button"
                    onClick={() => onDeleteCustomTalisman(tl.name)}
                    className="text-red-500 hover:text-red-400"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </form>
      </div>
    </div>
  );
};

interface ExportModalProps {
  open: boolean;
  onClose: () => void;
  lang: Language;
  currentStats: VirtueSpread;
  selectedPactId: string;
  selectedRuneId: string;
  presets: SavedBuildPreset[];
  onLoadPreset: (preset: SavedBuildPreset) => void;
  onDeletePreset: (id: string) => void;
}

export const ExportModal: React.FC<ExportModalProps> = ({
  open,
  onClose,
  lang,
  currentStats,
  selectedPactId,
  selectedRuneId,
  presets,
  onLoadPreset,
  onDeletePreset
}) => {
  const [copied, setCopied] = useState(false);

  if (!open) return null;

  const sharePayload = {
    stats: currentStats,
    pact: selectedPactId,
    rune: selectedRuneId
  };

  const shareJson = JSON.stringify(sharePayload, null, 2);

  const handleCopyLink = () => {
    const encoded = btoa(JSON.stringify(sharePayload));
    const url = `${window.location.origin}${window.location.pathname}?build=${encodeURIComponent(encoded)}`;
    navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="w-full max-w-xl max-h-[88vh] bg-white dark:bg-[#111720] border border-slate-200 dark:border-slate-800 rounded-xl flex flex-col overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <h2 className="text-lg font-display font-bold">
            {lang === 'pt' ? 'Builds Salvas e Exportação' : 'Saved Builds & Export'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-md hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-5 text-sm">
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-medium text-slate-500">
                {lang === 'pt' ? 'Build Atual (JSON)' : 'Current Build (JSON)'}
              </span>
              <button
                type="button"
                onClick={handleCopyLink}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md bg-[#9A7026] dark:bg-[#C89B4B] text-white dark:text-slate-950"
              >
                {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>
                  {copied
                    ? lang === 'pt'
                      ? 'Link Copiado'
                      : 'Link Copied'
                    : lang === 'pt'
                      ? 'Copiar Link Compartilhável'
                      : 'Copy Shareable Link'}
                </span>
              </button>
            </div>
            <pre className="p-3 rounded-lg bg-slate-100 dark:bg-[#0B0F14] border border-slate-200 dark:border-slate-800 text-xs font-mono-tabular overflow-x-auto">
              {shareJson}
            </pre>
          </div>

          <div>
            <div className="text-xs font-medium text-slate-500 mb-2">
              {lang === 'pt' ? 'Presets Salvos' : 'Saved Presets'} ({presets.length})
            </div>
            {presets.length === 0 ? (
              <p className="text-xs text-slate-500">
                {lang === 'pt'
                  ? 'Nenhuma build salva ainda. Use o botão Salvar Build em Distribuição ou Maximização.'
                  : 'No saved presets yet. Use Save Build in Allocator or Stat Maxer.'}
              </p>
            ) : (
              <div className="space-y-2">
                {presets.map((p) => (
                  <div
                    key={p.id}
                    className="p-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0D1219] flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="font-medium text-xs truncate">{p.name}</div>
                      <div className="text-[11px] font-mono-tabular text-slate-500">
                        {p.virtues.courage}C / {p.virtues.spirit}S /{' '}
                        {p.virtues.grace}G
                        {p.weaponName ? ` · ${p.weaponName}` : ''}
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          onLoadPreset(p);
                          onClose();
                        }}
                        className="px-2.5 py-1 text-xs font-medium rounded bg-slate-900 dark:bg-slate-800 text-white"
                      >
                        {lang === 'pt' ? 'Carregar' : 'Load'}
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeletePreset(p.id)}
                        className="p-1 text-red-500 hover:text-red-400"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
