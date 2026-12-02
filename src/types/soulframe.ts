export type VirtueKey = 'courage' | 'spirit' | 'grace';
export type QuestVirtueChoice = 'none' | VirtueKey;

export interface EnvoyBudgetConfig {
  envoyLevel: number; // 1 to 19
  quests: {
    wolf: QuestVirtueChoice;
    bear: QuestVirtueChoice;
    inquisitor: QuestVirtueChoice;
  };
  pactNodes: VirtueSpread; // 0, 1, 3, or 6 per virtue
  elixirs: {
    courage: boolean; // Curaidh (+10)
    spirit: boolean; // Dancing Galdre (+10)
    grace: boolean; // Shademaker (+10)
  };
}

export interface VirtueSpread {
  courage: number;
  spirit: number;
  grace: number;
}

export type WeaponSlot = 'Weapon' | 'Sidearm';

export interface Weapon {
  name: string;
  slot: WeaponSlot;
  type: string;
  moveset: string;
  requirements: VirtueSpread;
  attunement: VirtueSpread;
  baseAttack: number;
  maxAttack: number;
  damageCap: number;
  patch?: string;
  event?: string;
  origin?: string;
  isCustom?: boolean;
}

export type ArmorSlot = 'Helm' | 'Cuirass' | 'Leggings';

export interface ArmorBaseStats {
  physical: number;
  magick: number;
  stability: number;
}

export interface ArmorAttunement {
  physical: VirtueSpread;
  magick: VirtueSpread;
  stability: VirtueSpread;
}

export interface ArmorPiece {
  name: string;
  slot: ArmorSlot;
  set: string;
  baseStats: ArmorBaseStats;
  requirements: VirtueSpread;
  attunement: ArmorAttunement;
  patch?: string;
  event?: string;
  isCustom?: boolean;
}

export interface Talisman {
  name: string;
  slot: 'Talisman';
  set: string;
  rarity: string;
  stats: VirtueSpread;
  patch?: string;
  event?: string;
  isCustom?: boolean;
}

export interface PactSkillStatsContext {
  virtues: VirtueSpread;
  armorPhysical?: number;
  lang?: 'pt' | 'en';
}

export interface PactSkillComputed {
  damageLabelPt: string;
  damageLabelEn: string;
  damageValue: string;
  buffLabelPt?: string;
  buffLabelEn?: string;
  buffValue?: string;
  durationValue: string;
  cooldownBase: number;
  cooldownEffective: number;
  cooldownNotePt?: string;
  cooldownNoteEn?: string;
  formulaText: string;
}

export interface PactAbility {
  name: string;
  virtue: VirtueKey | 'neutral';
  typePt: string;
  typeEn: string;
  descriptionPt: string;
  descriptionEn: string;
  computeStats: (ctx: PactSkillStatsContext) => PactSkillComputed;
}

export interface Pact {
  id: string;
  name: string;
  titlePt: string;
  titleEn: string;
  primaryVirtue: VirtueKey;
  patch?: string;
  event?: string;
  arcanics: PactAbility[];
  passives: {
    name: string;
    effectPt: string;
    effectEn: string;
  }[];
  notesPt: string;
  notesEn: string;
}

export interface Rune {
  id: string;
  name: string;
  combatArt: string;
  totemSlot: VirtueKey;
  patch?: string;
  event?: string;
  effectPt: string;
  effectEn: string;
}

export interface Joinery {
  name: string;
  virtue: VirtueKey | null;
  tier: number;
}

export interface CalculatedArmorStats {
  physical: number;
  magick: number;
  stability: number;
  total: number;
  weightedTotal: number;
  requirementsMet: boolean;
}

export interface CalculatedArmorResult {
  piece: ArmorPiece;
  calculated: CalculatedArmorStats;
}

export interface CalculatedWeaponStats {
  baseDamage: number;
  bonusDamage: number;
  finalDamage: number;
  requirementsMet: boolean;
}

export interface CalculatedWeaponResult {
  weapon: Weapon;
  displayName: string;
  joinery: Joinery;
  calculated: CalculatedWeaponStats;
}

export interface DefenseSkews {
  physical: number;
  magick: number;
  stability: number;
}

export type MaxerTargetObjective = 'armor' | 'courage' | 'spirit' | 'grace';
export type PactPreference = 'maximize' | 'minimize';

export interface PactCombination extends VirtueSpread {
  cost: number;
}

export interface StatMaxerResult {
  allocation: VirtueSpread;
  talisman: Talisman;
  pact: PactCombination;
  extStats: VirtueSpread;
  totalStats: VirtueSpread;
  optimalJoinery: {
    name: string;
    virtue: VirtueKey | null;
    tier: number;
    calc?: CalculatedWeaponStats;
  };
  weapon: Weapon;
  requiredDamageCap: number;
  hitDamageCap: boolean;
  pairedWeapon?: {
    weapon: Weapon;
    joineryName: string;
    calculated: CalculatedWeaponStats;
    joineryTier: number;
  } | null;
  armor: {
    bestHelm: CalculatedArmorResult | null;
    bestCuirass: CalculatedArmorResult | null;
    bestLeggings: CalculatedArmorResult | null;
    total: number;
  };
}

export type BreakpointStatus = 'optimal' | 'near' | 'suboptimal';

export interface BuildBreakpointSummary {
  overallStatus: BreakpointStatus;
  life: number;
  lifeMet: boolean;
  lifeTarget: number;
  maxVirtue: number;
  gearTierMet: boolean;
  gearTierTarget: number;
  spiritCdrPct: number;
  spiritCdrMet: boolean;
  spiritTarget: number;
  paired: {
    status: BreakpointStatus;
    cap: number;
    hitCap: boolean;
    reqsMet: boolean;
    pctOfCap: number;
  } | null;
  armor: {
    status: BreakpointStatus;
    reqsMetCount: number;
    totalPieces: number;
    allReqsMet: boolean;
    rawTotal: number;
    defTarget: number;
    defMet: boolean;
  };
}

export interface SavedBuildPreset {
  id: string;
  name: string;
  createdAt: string;
  mode: 'allocator' | 'maxer';
  virtues: VirtueSpread;
  weaponName?: string;
  pactId?: string;
  runeName?: string;
  talismanName?: string;
  notes?: string;
}
