import {
  ArmorPiece,
  BreakpointStatus,
  BuildBreakpointSummary,
  CalculatedArmorResult,
  CalculatedArmorStats,
  CalculatedWeaponStats,
  DefenseSkews,
  EnvoyBudgetConfig,
  Joinery,
  MaxerTargetObjective,
  PactCombination,
  PactPreference,
  QuestVirtueChoice,
  StatMaxerResult,
  Talisman,
  VirtueKey,
  VirtueSpread,
  Weapon,
  WeaponSlot
} from '../types/soulframe';

export const DEFAULT_ENVOY_BUDGET: EnvoyBudgetConfig = {
  envoyLevel: 19,
  quests: { wolf: 'none', bear: 'none', inquisitor: 'none' },
  pactNodes: { courage: 0, spirit: 0, grace: 0 },
  elixirs: { courage: false, spirit: false, grace: false }
};

// Pact virtue nodes (Mora's Pride, Iridis' Favour, Saphene's Gift).
// Rank N adds +N virtue and costs N Pact points, so the cumulative bonus
// and the cumulative cost are equal: rank 3 = +6 virtue for 6 points.
export const PACT_NODE_TIERS = [
  { tier: 0, bonus: 0, cost: 0 },
  { tier: 1, bonus: 1, cost: 1 },
  { tier: 2, bonus: 3, cost: 3 },
  { tier: 3, bonus: 6, cost: 6 }
] as const;

// Spirit reduces Pact Arcanic cooldowns by 1.5% per point, capped at 90%.
export const SPIRIT_CDR_PER_POINT = 0.015;
export const SPIRIT_CDR_CAP = 0.9;

export function computeSpiritCdr(spirit: number): number {
  return Math.min(SPIRIT_CDR_CAP, Math.max(0, spirit) * SPIRIT_CDR_PER_POINT);
}

// Thresholds used by the breakpoint panel. These are this tool's own
// heuristics for an "endgame-ready" build, not hard game rules.
export const BREAKPOINT_TARGETS = {
  life: 350,
  gearTier: 21,
  spirit: 30,
  armorDefense: 85,
  armorDefenseNear: 60,
  pairedNearPct: 90
} as const;

// Upper bound for the Stat Maxer search space (points to distribute).
export const MAX_MAXER_TOTAL_POINTS = 120;

// Most Pact points that can be spent on virtue nodes (three nodes at rank 3).
export const MAX_PACT_POINTS = PACT_NODE_TIERS[PACT_NODE_TIERS.length - 1].cost * 3;

export interface EnvoyBudgetBounds {
  envoyLevel: number;
  prismLimit: number;
  freePointsTotal: number;
  questBonus: VirtueSpread;
  elixirBonus: VirtueSpread;
  fixedBonus: VirtueSpread;
  minVirtues: VirtueSpread;
  maxVirtues: VirtueSpread;
  maxTotalCombined: number;
}

export function computeBudgetBounds(
  budget: EnvoyBudgetConfig
): EnvoyBudgetBounds {
  const envoyLevel = Math.max(1, Math.min(19, Math.round(budget.envoyLevel || 1)));
  const prismLimit = 16 + envoyLevel;
  const freePointsTotal = prismLimit - 3;

  const questChoices: QuestVirtueChoice[] = [
    budget.quests.wolf,
    budget.quests.bear,
    budget.quests.inquisitor
  ];

  const questBonus: VirtueSpread = {
    courage: questChoices.filter((q) => q === 'courage').length,
    spirit: questChoices.filter((q) => q === 'spirit').length,
    grace: questChoices.filter((q) => q === 'grace').length
  };

  const elixirBonus: VirtueSpread = {
    courage: budget.elixirs?.courage ? 10 : 0,
    spirit: budget.elixirs?.spirit ? 10 : 0,
    grace: budget.elixirs?.grace ? 10 : 0
  };

  const fixedBonus: VirtueSpread = {
    courage:
      questBonus.courage + (budget.pactNodes.courage || 0) + elixirBonus.courage,
    spirit:
      questBonus.spirit + (budget.pactNodes.spirit || 0) + elixirBonus.spirit,
    grace:
      questBonus.grace + (budget.pactNodes.grace || 0) + elixirBonus.grace
  };

  const minVirtues: VirtueSpread = {
    courage: 1 + fixedBonus.courage,
    spirit: 1 + fixedBonus.spirit,
    grace: 1 + fixedBonus.grace
  };

  const maxVirtues: VirtueSpread = {
    courage: minVirtues.courage + freePointsTotal,
    spirit: minVirtues.spirit + freePointsTotal,
    grace: minVirtues.grace + freePointsTotal
  };

  const maxTotalCombined =
    prismLimit +
    fixedBonus.courage +
    fixedBonus.spirit +
    fixedBonus.grace;

  return {
    envoyLevel,
    prismLimit,
    freePointsTotal,
    questBonus,
    elixirBonus,
    fixedBonus,
    minVirtues,
    maxVirtues,
    maxTotalCombined
  };
}

export function clampStatsToBudget(
  stats: VirtueSpread,
  budget: EnvoyBudgetConfig
): VirtueSpread {
  const bounds = computeBudgetBounds(budget);
  const keys: VirtueKey[] = ['courage', 'spirit', 'grace'];

  const next: VirtueSpread = {
    courage: Math.max(bounds.minVirtues.courage, Math.round(stats.courage || 0)),
    spirit: Math.max(bounds.minVirtues.spirit, Math.round(stats.spirit || 0)),
    grace: Math.max(bounds.minVirtues.grace, Math.round(stats.grace || 0))
  };

  let excess =
    next.courage + next.spirit + next.grace - bounds.maxTotalCombined;

  while (excess > 0) {
    // Trim from the virtue with the largest available slack above minimum
    let bestKey: VirtueKey | null = null;
    let bestSlack = 0;
    for (const k of keys) {
      const slack = next[k] - bounds.minVirtues[k];
      if (slack > bestSlack) {
        bestSlack = slack;
        bestKey = k;
      }
    }
    if (!bestKey || bestSlack <= 0) break;
    const deduct = Math.min(excess, bestSlack);
    next[bestKey] -= deduct;
    excess -= deduct;
  }

  return next;
}

export function reconcileStatsWithBudget(
  currentStats: VirtueSpread,
  prevBudget: EnvoyBudgetConfig,
  nextBudget: EnvoyBudgetConfig
): VirtueSpread {
  const prevBounds = computeBudgetBounds(prevBudget);
  const nextBounds = computeBudgetBounds(nextBudget);

  // Preserve the user's Prism allocation per virtue, then apply the new fixed bonuses
  const preservedPrism: VirtueSpread = {
    courage: Math.max(1, currentStats.courage - prevBounds.fixedBonus.courage),
    spirit: Math.max(1, currentStats.spirit - prevBounds.fixedBonus.spirit),
    grace: Math.max(1, currentStats.grace - prevBounds.fixedBonus.grace)
  };

  const shifted: VirtueSpread = {
    courage: preservedPrism.courage + nextBounds.fixedBonus.courage,
    spirit: preservedPrism.spirit + nextBounds.fixedBonus.spirit,
    grace: preservedPrism.grace + nextBounds.fixedBonus.grace
  };

  return clampStatsToBudget(shifted, nextBudget);
}

export const GLOBAL_JOINERIES: Joinery[] = [
  { name: 'Blessed by Mora', virtue: 'courage', tier: 1 },
  { name: 'Twice Blessed by Mora', virtue: 'courage', tier: 2 },
  { name: 'Thrice Blessed by Mora', virtue: 'courage', tier: 3 },
  { name: 'Blessed by Saphene', virtue: 'grace', tier: 1 },
  { name: 'Twice Blessed by Saphene', virtue: 'grace', tier: 2 },
  { name: 'Thrice Blessed by Saphene', virtue: 'grace', tier: 3 },
  { name: 'Blessed by Iridis', virtue: 'spirit', tier: 1 },
  { name: 'Twice Blessed by Iridis', virtue: 'spirit', tier: 2 },
  { name: 'Thrice Blessed by Iridis', virtue: 'spirit', tier: 3 }
];

export const NONE_JOINERY: Joinery = { name: 'None', virtue: null, tier: 0 };

export function getJoineryList(joineryEnabled: boolean): Joinery[] {
  return [NONE_JOINERY, ...(joineryEnabled ? GLOBAL_JOINERIES : [])];
}

export function getPactCombinations(
  pactEnabled: boolean,
  availablePactPoints: number
): PactCombination[] {
  if (!pactEnabled || availablePactPoints <= 0) {
    return [{ courage: 0, spirit: 0, grace: 0, cost: 0 }];
  }
  const combinations: PactCombination[] = [];
  for (const c of PACT_NODE_TIERS) {
    for (const s of PACT_NODE_TIERS) {
      for (const g of PACT_NODE_TIERS) {
        const cost = c.cost + s.cost + g.cost;
        if (cost <= availablePactPoints) {
          combinations.push({
            courage: c.bonus,
            spirit: s.bonus,
            grace: g.bonus,
            cost
          });
        }
      }
    }
  }
  return combinations;
}

export function checkRequirements(
  requirements: Partial<VirtueSpread>,
  envoyStats: VirtueSpread
): boolean {
  return (
    envoyStats.courage >= (requirements.courage || 0) &&
    envoyStats.spirit >= (requirements.spirit || 0) &&
    envoyStats.grace >= (requirements.grace || 0)
  );
}

export function getWeaponMaxPossibleDamage(weapon: Weapon, useMaxLevel = true): number {
  if (weapon.damageCap && weapon.damageCap > 0) {
    return weapon.damageCap;
  }
  // Fallback for custom weapons without an explicit cap.
  const baseDamage = useMaxLevel ? weapon.maxAttack : weapon.baseAttack;
  return baseDamage + weapon.baseAttack * 1.5;
}

export function estimateEnvoyLife(stats: VirtueSpread): number {
  // Verified Wiki formula: 100 base + 12 per Courage + 6 per Grace + 3 per Spirit
  return 100 + stats.courage * 12 + stats.grace * 6 + stats.spirit * 3;
}

export function evaluateBuildBreakpoints(
  result: StatMaxerResult
): BuildBreakpointSummary {
  const lifeTarget = BREAKPOINT_TARGETS.life;
  const gearTierTarget = BREAKPOINT_TARGETS.gearTier;
  const spiritTarget = BREAKPOINT_TARGETS.spirit;
  const armorDefTarget = BREAKPOINT_TARGETS.armorDefense;

  const life = estimateEnvoyLife(result.totalStats);
  const lifeMet = life >= lifeTarget;

  const maxVirtue = Math.max(
    result.totalStats.courage,
    result.totalStats.spirit,
    result.totalStats.grace
  );
  const gearTierMet = maxVirtue >= gearTierTarget;

  const spiritCdrPct =
    Math.round(computeSpiritCdr(result.totalStats.spirit) * 1000) / 10;
  const spiritCdrMet = result.totalStats.spirit >= spiritTarget;

  const armorPieces = [
    result.armor.bestHelm,
    result.armor.bestCuirass,
    result.armor.bestLeggings
  ].filter((p): p is CalculatedArmorResult => Boolean(p));

  const reqsMetCount = armorPieces.filter(
    (p) => p.calculated.requirementsMet
  ).length;
  const totalPieces = armorPieces.length;
  const allReqsMet = totalPieces === 3 && reqsMetCount === 3;
  const rawTotal = armorPieces.reduce((sum, p) => sum + p.calculated.total, 0);
  const defMet = rawTotal >= armorDefTarget;

  let armorStatus: BreakpointStatus = 'suboptimal';
  if (allReqsMet && defMet) {
    armorStatus = 'optimal';
  } else if (allReqsMet && rawTotal >= BREAKPOINT_TARGETS.armorDefenseNear) {
    armorStatus = 'near';
  }

  let paired: BuildBreakpointSummary['paired'] = null;
  if (result.pairedWeapon) {
    const cap = getWeaponMaxPossibleDamage(result.pairedWeapon.weapon);
    const dmg = result.pairedWeapon.calculated.finalDamage;
    const reqsMet = result.pairedWeapon.calculated.requirementsMet;
    const hitCap = dmg >= cap;
    const pctOfCap = cap > 0 ? Math.round((dmg / cap) * 100) : 100;

    let pairedStatus: BreakpointStatus = 'suboptimal';
    if (reqsMet && hitCap) {
      pairedStatus = 'optimal';
    } else if (reqsMet && pctOfCap >= BREAKPOINT_TARGETS.pairedNearPct) {
      pairedStatus = 'near';
    }

    paired = {
      status: pairedStatus,
      cap,
      hitCap,
      reqsMet,
      pctOfCap
    };
  }

  let overallStatus: BreakpointStatus = 'suboptimal';
  if (result.hitDamageCap && lifeMet && gearTierMet && allReqsMet) {
    overallStatus = 'optimal';
  } else if (result.hitDamageCap && allReqsMet) {
    overallStatus = 'near';
  }

  return {
    overallStatus,
    life,
    lifeMet,
    lifeTarget,
    maxVirtue,
    gearTierMet,
    gearTierTarget,
    spiritCdrPct,
    spiritCdrMet,
    spiritTarget,
    paired,
    armor: {
      status: armorStatus,
      reqsMetCount,
      totalPieces,
      allReqsMet,
      rawTotal,
      defTarget: armorDefTarget,
      defMet
    }
  };
}

export function calculateArmorStats(
  armorPiece: ArmorPiece,
  envoyStats: VirtueSpread,
  skews: DefenseSkews = { physical: 1, magick: 1, stability: 1 }
): CalculatedArmorStats {
  const base = armorPiece.baseStats;
  const reqs = armorPiece.requirements;
  if (!checkRequirements(reqs, envoyStats)) {
    const weighted =
      base.physical * skews.physical +
      base.magick * skews.magick +
      base.stability * skews.stability;
    return {
      physical: base.physical,
      magick: base.magick,
      stability: base.stability,
      total: base.physical + base.magick + base.stability,
      weightedTotal: Math.round(weighted * 10) / 10,
      requirementsMet: false
    };
  }

  const c = envoyStats.courage;
  const s = envoyStats.spirit;
  const g = envoyStats.grace;

  const physPips = armorPiece.attunement.physical;
  const physBonus = Math.floor(
    ((c * (physPips.courage || 0) +
      s * (physPips.spirit || 0) +
      g * (physPips.grace || 0)) *
      12) /
      100
  );

  const magPips = armorPiece.attunement.magick;
  const magBonus = Math.floor(
    ((c * (magPips.courage || 0) +
      s * (magPips.spirit || 0) +
      g * (magPips.grace || 0)) *
      12) /
      100
  );

  const stabPips = armorPiece.attunement.stability;
  const stabBonus = Math.floor(
    ((c * (stabPips.courage || 0) +
      s * (stabPips.spirit || 0) +
      g * (stabPips.grace || 0)) *
      12) /
      100
  );

  const physical = base.physical + physBonus;
  const magick = base.magick + magBonus;
  const stability = base.stability + stabBonus;
  const weighted =
    physical * skews.physical +
    magick * skews.magick +
    stability * skews.stability;

  return {
    physical,
    magick,
    stability,
    total: physical + magick + stability,
    weightedTotal: Math.round(weighted * 10) / 10,
    requirementsMet: true
  };
}

export function calculateWeaponStats(
  weapon: Weapon,
  envoyStats: VirtueSpread,
  joinery: { enabled: boolean; virtue: string | null; tier: number } | null = null,
  useMaxLevel = true
): CalculatedWeaponStats {
  const baseDamage = useMaxLevel ? weapon.maxAttack : weapon.baseAttack;
  const requirementsMet = checkRequirements(weapon.requirements, envoyStats);

  if (!requirementsMet) {
    return {
      baseDamage,
      bonusDamage: 0,
      finalDamage: baseDamage,
      requirementsMet: false
    };
  }

  const pips = {
    courage: weapon.attunement.courage || 0,
    spirit: weapon.attunement.spirit || 0,
    grace: weapon.attunement.grace || 0
  };

  if (joinery && joinery.enabled && joinery.virtue) {
    if (joinery.virtue === 'courage') pips.courage += joinery.tier;
    else if (joinery.virtue === 'spirit') pips.spirit += joinery.tier;
    else if (joinery.virtue === 'grace') pips.grace += joinery.tier;
  }

  pips.courage = Math.min(5, pips.courage);
  pips.spirit = Math.min(5, pips.spirit);
  pips.grace = Math.min(5, pips.grace);

  let bonusDamage =
    envoyStats.courage * (pips.courage / 2) +
    envoyStats.spirit * (pips.spirit / 2) +
    envoyStats.grace * (pips.grace / 2);

  let finalDamage = baseDamage + bonusDamage;
  const effectiveCap = getWeaponMaxPossibleDamage(weapon, useMaxLevel);
  if (finalDamage > effectiveCap) {
    finalDamage = effectiveCap;
    bonusDamage = effectiveCap - baseDamage;
  }

  return {
    baseDamage,
    bonusDamage: Math.round(bonusDamage),
    finalDamage: Math.round(finalDamage),
    requirementsMet: true
  };
}

export function getBestWeaponForSlot(
  slot: WeaponSlot,
  envoyStats: VirtueSpread,
  allowedWeapons: Weapon[],
  joineryEnabled: boolean
) {
  const joineriesToTest = getJoineryList(joineryEnabled);
  let bestWeaponConfig: {
    weapon: Weapon;
    joineryName: string;
    calculated: CalculatedWeaponStats;
    joineryTier: number;
  } | null = null;
  let maxDamage = -1;

  const filtered = allowedWeapons.filter((w) => w.slot === slot);
  for (const weapon of filtered) {
    let weaponMax = -1;
    for (const joinery of joineriesToTest) {
      const jState =
        joinery.tier === 0
          ? null
          : { enabled: true, virtue: joinery.virtue, tier: joinery.tier };
      const calc = calculateWeaponStats(weapon, envoyStats, jState);
      if (calc.finalDamage > weaponMax) weaponMax = calc.finalDamage;
    }

    if (weaponMax > maxDamage) {
      maxDamage = weaponMax;
      for (const joinery of joineriesToTest) {
        const jState =
          joinery.tier === 0
            ? null
            : { enabled: true, virtue: joinery.virtue, tier: joinery.tier };
        const calc = calculateWeaponStats(weapon, envoyStats, jState);
        if (calc.finalDamage === weaponMax) {
          bestWeaponConfig = {
            weapon,
            joineryName: joinery.name,
            calculated: calc,
            joineryTier: joinery.tier
          };
          break;
        }
      }
    }
  }
  return bestWeaponConfig;
}

export interface StatMaxerParams {
  totalPoints: number;
  minReqs: VirtueSpread;
  extStats: VirtueSpread;
  targetObjective: MaxerTargetObjective;
  weapon: Weapon;
  allowedTalismans: Talisman[];
  allowedArmor: ArmorPiece[];
  allowedWeapons: Weapon[];
  skews: DefenseSkews;
  joineryEnabled: boolean;
  pactEnabled: boolean;
  availablePactPoints: number;
  pactPref: PactPreference;
}

export function solveStatMaxerAsync(
  params: StatMaxerParams,
  onProgress: (percent: number) => void,
  onComplete: (result: StatMaxerResult | null) => void,
  isCancelled: () => boolean
): void {
  const {
    totalPoints,
    minReqs,
    extStats,
    targetObjective,
    weapon,
    allowedTalismans,
    allowedArmor,
    allowedWeapons,
    skews,
    joineryEnabled,
    pactEnabled,
    availablePactPoints,
    pactPref
  } = params;

  const joineriesToTest = getJoineryList(joineryEnabled);
  const pactCombinations = getPactCombinations(pactEnabled, availablePactPoints);
  const requiredDamageCap = getWeaponMaxPossibleDamage(weapon);
  const weaponBase = weapon.maxAttack;

  const modifiers: {
    pact: PactCombination;
    talisman: Talisman;
    c: number;
    s: number;
    g: number;
  }[] = [];

  for (let p = 0; p < pactCombinations.length; p++) {
    for (let t = 0; t < allowedTalismans.length; t++) {
      const pact = pactCombinations[p];
      const talisman = allowedTalismans[t];
      modifiers.push({
        pact,
        talisman,
        c: pact.courage + talisman.stats.courage + extStats.courage,
        s: pact.spirit + talisman.stats.spirit + extStats.spirit,
        g: pact.grace + talisman.stats.grace + extStats.grace
      });
    }
  }

  const weaponJoineries = joineriesToTest.map((joinery) => {
    let cPip = weapon.attunement.courage || 0;
    let sPip = weapon.attunement.spirit || 0;
    let gPip = weapon.attunement.grace || 0;

    if (joinery.tier > 0) {
      if (joinery.virtue === 'courage') cPip += joinery.tier;
      else if (joinery.virtue === 'spirit') sPip += joinery.tier;
      else if (joinery.virtue === 'grace') gPip += joinery.tier;
    }
    return {
      name: joinery.name,
      virtue: joinery.virtue,
      tier: joinery.tier,
      cHalf: Math.min(5, cPip) / 2,
      sHalf: Math.min(5, sPip) / 2,
      gHalf: Math.min(5, gPip) / 2
    };
  });

  // Many pact/talisman combinations land on the same virtue totals, so the
  // (expensive) best-armor score is memoized per (C, S, G) triple.
  const armorScoreCache = new Map<number, number>();
  const findBestArmorScore = (totalC: number, totalS: number, totalG: number) => {
    const key = (totalC * 1024 + totalS) * 1024 + totalG;
    const cached = armorScoreCache.get(key);
    if (cached !== undefined) return cached;
    const score = computeBestArmorScore(totalC, totalS, totalG);
    armorScoreCache.set(key, score);
    return score;
  };

  function computeBestArmorScore(totalC: number, totalS: number, totalG: number) {
    let helmMax = -1;
    let cuirassMax = -1;
    let leggingsMax = -1;
    for (let i = 0; i < allowedArmor.length; i++) {
      const p = allowedArmor[i];
      const req = p.requirements;
      if (
        totalC < (req.courage || 0) ||
        totalS < (req.spirit || 0) ||
        totalG < (req.grace || 0)
      ) {
        continue;
      }
      const base = p.baseStats;
      const physBonus = Math.floor(
        ((totalC * (p.attunement.physical.courage || 0) +
          totalS * (p.attunement.physical.spirit || 0) +
          totalG * (p.attunement.physical.grace || 0)) *
          12) /
          100
      );
      const magBonus = Math.floor(
        ((totalC * (p.attunement.magick.courage || 0) +
          totalS * (p.attunement.magick.spirit || 0) +
          totalG * (p.attunement.magick.grace || 0)) *
          12) /
          100
      );
      const stabBonus = Math.floor(
        ((totalC * (p.attunement.stability.courage || 0) +
          totalS * (p.attunement.stability.spirit || 0) +
          totalG * (p.attunement.stability.grace || 0)) *
          12) /
          100
      );

      const score =
        (base.physical + physBonus) * skews.physical +
        (base.magick + magBonus) * skews.magick +
        (base.stability + stabBonus) * skews.stability;

      if (p.slot === 'Helm' && score > helmMax) helmMax = score;
      else if (p.slot === 'Cuirass' && score > cuirassMax) cuirassMax = score;
      else if (p.slot === 'Leggings' && score > leggingsMax) leggingsMax = score;
    }
    return (
      Math.max(0, helmMax) +
      Math.max(0, cuirassMax) +
      Math.max(0, leggingsMax)
    );
  }

  let maxTalismanC = 0;
  let maxTalismanS = 0;
  let maxTalismanG = 0;
  for (const t of allowedTalismans) {
    if (t.stats.courage > maxTalismanC) maxTalismanC = t.stats.courage;
    if (t.stats.spirit > maxTalismanS) maxTalismanS = t.stats.spirit;
    if (t.stats.grace > maxTalismanG) maxTalismanG = t.stats.grace;
  }

  let maxPactC = 0;
  let maxPactS = 0;
  let maxPactG = 0;
  for (const pc of pactCombinations) {
    if (pc.courage > maxPactC) maxPactC = pc.courage;
    if (pc.spirit > maxPactS) maxPactS = pc.spirit;
    if (pc.grace > maxPactG) maxPactG = pc.grace;
  }

  const requiredC = Math.max(minReqs.courage, weapon.requirements.courage || 0);
  const requiredS = Math.max(minReqs.spirit, weapon.requirements.spirit || 0);
  const requiredG = Math.max(minReqs.grace, weapon.requirements.grace || 0);

  const minCAlloc = Math.max(
    1,
    requiredC - maxTalismanC - maxPactC - extStats.courage
  );
  const minSAlloc = Math.max(
    1,
    requiredS - maxTalismanS - maxPactS - extStats.spirit
  );
  const minGAlloc = Math.max(
    1,
    requiredG - maxTalismanG - maxPactG - extStats.grace
  );

  if (minCAlloc + minSAlloc + minGAlloc > totalPoints) {
    onProgress(100);
    onComplete(null);
    return;
  }

  let bestConfig: StatMaxerResult | null = null;
  let bestObjectiveValue = -1;
  let bestTiebreakerArmorDef = -1;
  let bestCappedDamage = -1;

  const maxCAlloc = totalPoints - minSAlloc - minGAlloc;
  const totalSteps = maxCAlloc - minCAlloc + 1;

  // Search state kept across time slices so the UI thread is never blocked
  // for longer than CHUNK_BUDGET_MS.
  const CHUNK_BUDGET_MS = 12;
  let allocC = minCAlloc;
  let allocS = minSAlloc;

  function runTimeChunk() {
    if (isCancelled()) return;
    const startTick = performance.now();

    while (allocC <= maxCAlloc) {
      const maxSAlloc = totalPoints - allocC - minGAlloc;

      for (; allocS <= maxSAlloc; allocS++) {
        if (performance.now() - startTick > CHUNK_BUDGET_MS) {
          const completedSteps =
            allocC - minCAlloc + (allocS - minSAlloc) / (maxSAlloc - minSAlloc + 1);
          onProgress(
            Math.min(99, Math.round((completedSteps / totalSteps) * 100))
          );
          setTimeout(runTimeChunk, 0);
          return;
        }

        const allocG = totalPoints - allocC - allocS;
        const allocation: VirtueSpread = {
          courage: allocC,
          spirit: allocS,
          grace: allocG
        };

        for (let mIdx = 0; mIdx < modifiers.length; mIdx++) {
          const mod = modifiers[mIdx];
          const tC = allocC + mod.c;
          const tS = allocS + mod.s;
          const tG = allocG + mod.g;

          if (
            tC < minReqs.courage ||
            tS < minReqs.spirit ||
            tG < minReqs.grace
          ) {
            continue;
          }
          if (
            tC < (weapon.requirements.courage || 0) ||
            tS < (weapon.requirements.spirit || 0) ||
            tG < (weapon.requirements.grace || 0)
          ) {
            continue;
          }

          let maxDamageFound = -1;
          let optJoinery = weaponJoineries[0];

          for (let jIdx = 0; jIdx < weaponJoineries.length; jIdx++) {
            const wj = weaponJoineries[jIdx];
            let dmg =
              weaponBase + tC * wj.cHalf + tS * wj.sHalf + tG * wj.gHalf;
            if (dmg > requiredDamageCap) dmg = requiredDamageCap;
            if (dmg > maxDamageFound) {
              maxDamageFound = dmg;
              optJoinery = wj;
            }
          }

          const cappedDamage = Math.min(maxDamageFound, requiredDamageCap);
          if (cappedDamage < bestCappedDamage) continue;

          for (let jIdx = 0; jIdx < weaponJoineries.length; jIdx++) {
            const wj = weaponJoineries[jIdx];
            let dmg =
              weaponBase + tC * wj.cHalf + tS * wj.sHalf + tG * wj.gHalf;
            if (dmg > requiredDamageCap) dmg = requiredDamageCap;
            if (dmg === maxDamageFound) {
              optJoinery = wj;
              break;
            }
          }

          const armorScore =
            targetObjective === 'armor'
              ? findBestArmorScore(tC, tS, tG)
              : 0;
          let score = 0;
          if (targetObjective === 'courage') score = tC;
          else if (targetObjective === 'spirit') score = tS;
          else if (targetObjective === 'grace') score = tG;
          else if (targetObjective === 'armor') score = armorScore;

          let isBetter = false;

          if (cappedDamage > bestCappedDamage) {
            isBetter = true;
          } else if (cappedDamage === bestCappedDamage) {
            if (score > bestObjectiveValue) {
              isBetter = true;
            } else if (score === bestObjectiveValue) {
              if (armorScore > bestTiebreakerArmorDef) {
                isBetter = true;
              } else if (armorScore === bestTiebreakerArmorDef) {
                if (pactPref === 'minimize') {
                  isBetter =
                    mod.pact.cost < (bestConfig ? bestConfig.pact.cost : 999);
                } else {
                  isBetter =
                    mod.pact.cost > (bestConfig ? bestConfig.pact.cost : -1);
                }
              }
            }
          }

          if (isBetter) {
            bestCappedDamage = cappedDamage;
            bestObjectiveValue = score;
            bestTiebreakerArmorDef = armorScore;
            bestConfig = {
              allocation,
              talisman: mod.talisman,
              pact: mod.pact,
              extStats,
              totalStats: { courage: tC, spirit: tS, grace: tG },
              optimalJoinery: {
                name: optJoinery.name,
                virtue: optJoinery.virtue,
                tier: optJoinery.tier
              },
              weapon,
              requiredDamageCap,
              hitDamageCap: cappedDamage >= requiredDamageCap,
              armor: {
                bestHelm: null,
                bestCuirass: null,
                bestLeggings: null,
                total: 0
              }
            };
          }
        }
      }

      allocC++;
      allocS = minSAlloc;
    }

    onProgress(100);
    if (bestConfig) {
      const fullJoineryState =
        bestConfig.optimalJoinery.tier === 0
          ? null
          : {
              enabled: true,
              virtue: bestConfig.optimalJoinery.virtue,
              tier: bestConfig.optimalJoinery.tier
            };
      bestConfig.optimalJoinery.calc = calculateWeaponStats(
        weapon,
        bestConfig.totalStats,
        fullJoineryState
      );

      const getFullArmor = (slot: 'Helm' | 'Cuirass' | 'Leggings') => {
        let best: CalculatedArmorResult | null = null;
        let maxW = -1;
        for (const p of allowedArmor) {
          if (p.slot !== slot) continue;
          const c = calculateArmorStats(p, bestConfig!.totalStats, skews);
          // Only consider pieces the build can actually equip, matching the
          // scoring used during the search (findBestArmorScore).
          if (!c.requirementsMet) continue;
          if (c.weightedTotal > maxW) {
            maxW = c.weightedTotal;
            best = { piece: p, calculated: c };
          }
        }
        return best;
      };

      const bestHelm = getFullArmor('Helm');
      const bestCuirass = getFullArmor('Cuirass');
      const bestLeggings = getFullArmor('Leggings');
      bestConfig.armor = {
        bestHelm,
        bestCuirass,
        bestLeggings,
        total:
          Math.round(
            ((bestHelm?.calculated.weightedTotal || 0) +
              (bestCuirass?.calculated.weightedTotal || 0) +
              (bestLeggings?.calculated.weightedTotal || 0)) *
              10
          ) / 10
      };

      const pairedSlot: WeaponSlot =
        weapon.slot === 'Weapon' ? 'Sidearm' : 'Weapon';
      bestConfig.pairedWeapon = getBestWeaponForSlot(
        pairedSlot,
        bestConfig.totalStats,
        allowedWeapons,
        joineryEnabled
      );
    }

    onComplete(bestConfig);
  }

  runTimeChunk();
}
