import { describe, expect, it } from 'vitest';
import armorData from '../data/armor.json';
import talismansData from '../data/talismans.json';
import weaponsData from '../data/weapons.json';
import {
  ArmorPiece,
  StatMaxerResult,
  Talisman,
  VirtueSpread,
  Weapon
} from '../types/soulframe';
import {
  calculateArmorStats,
  calculateWeaponStats,
  clampStatsToBudget,
  computeBudgetBounds,
  computeSpiritCdr,
  DEFAULT_ENVOY_BUDGET,
  estimateEnvoyLife,
  getJoineryList,
  getPactCombinations,
  getWeaponMaxPossibleDamage,
  MAX_PACT_POINTS,
  solveStatMaxerAsync,
  StatMaxerParams
} from './calculator';

const weapons = weaponsData as Weapon[];
const armor = armorData as ArmorPiece[];
const talismans = talismansData as Talisman[];

const NONE_TALISMAN: Talisman = {
  name: 'None',
  slot: 'Talisman',
  set: 'None',
  rarity: 'Common',
  stats: { courage: 0, spirit: 0, grace: 0 }
};

const testWeapon: Weapon = {
  name: 'Test Blade',
  slot: 'Weapon',
  type: 'Sword',
  moveset: 'Test',
  requirements: { courage: 10, spirit: 0, grace: 0 },
  attunement: { courage: 4, spirit: 0, grace: 1 },
  baseAttack: 40,
  maxAttack: 80,
  damageCap: 140
};

function runSolver(params: StatMaxerParams): Promise<StatMaxerResult | null> {
  return new Promise((resolve) => {
    solveStatMaxerAsync(params, () => {}, resolve, () => false);
  });
}

describe('computeBudgetBounds', () => {
  it('uses 16 + level prism points with 1 minimum per virtue', () => {
    const b = computeBudgetBounds(DEFAULT_ENVOY_BUDGET);
    expect(b.prismLimit).toBe(35);
    expect(b.freePointsTotal).toBe(32);
    expect(b.minVirtues).toEqual({ courage: 1, spirit: 1, grace: 1 });
    expect(b.maxTotalCombined).toBe(35);
  });

  it('adds quests, pact nodes and elixirs as fixed bonuses', () => {
    const b = computeBudgetBounds({
      envoyLevel: 10,
      quests: { wolf: 'courage', bear: 'courage', inquisitor: 'grace' },
      pactNodes: { courage: 6, spirit: 0, grace: 1 },
      elixirs: { courage: false, spirit: true, grace: false }
    });
    expect(b.prismLimit).toBe(26);
    expect(b.fixedBonus).toEqual({ courage: 8, spirit: 10, grace: 2 });
    expect(b.maxTotalCombined).toBe(26 + 20);
  });

  it('clamps the level to 1..19', () => {
    expect(computeBudgetBounds({ ...DEFAULT_ENVOY_BUDGET, envoyLevel: 99 }).envoyLevel).toBe(19);
    expect(computeBudgetBounds({ ...DEFAULT_ENVOY_BUDGET, envoyLevel: -3 }).envoyLevel).toBe(1);
  });
});

describe('clampStatsToBudget', () => {
  it('trims excess points down to the budget', () => {
    const out = clampStatsToBudget({ courage: 30, spirit: 20, grace: 10 }, DEFAULT_ENVOY_BUDGET);
    expect(out.courage + out.spirit + out.grace).toBe(35);
    expect(out.courage).toBeGreaterThanOrEqual(1);
  });

  it('raises virtues below the minimum', () => {
    const out = clampStatsToBudget({ courage: 0, spirit: 0, grace: 0 }, DEFAULT_ENVOY_BUDGET);
    expect(out).toEqual({ courage: 1, spirit: 1, grace: 1 });
  });
});

describe('getPactCombinations', () => {
  it('charges the cumulative node cost (rank 3 = +6 for 6 points)', () => {
    const combos = getPactCombinations(true, MAX_PACT_POINTS);
    expect(combos).toHaveLength(64);
    for (const c of combos) {
      expect(c.cost).toBe(c.courage + c.spirit + c.grace);
    }
    expect(combos).toContainEqual({ courage: 6, spirit: 6, grace: 6, cost: 18 });
  });

  it('respects the available points', () => {
    const combos = getPactCombinations(true, 6);
    expect(combos.every((c) => c.cost <= 6)).toBe(true);
    expect(combos).toContainEqual({ courage: 6, spirit: 0, grace: 0, cost: 6 });
    expect(combos).toContainEqual({ courage: 3, spirit: 3, grace: 0, cost: 6 });
    expect(combos).not.toContainEqual({ courage: 6, spirit: 1, grace: 0, cost: 7 });
  });

  it('returns only the empty combination when disabled', () => {
    expect(getPactCombinations(false, 18)).toEqual([
      { courage: 0, spirit: 0, grace: 0, cost: 0 }
    ]);
  });
});

describe('calculateWeaponStats', () => {
  it('adds half a point of damage per pip per virtue point', () => {
    const calc = calculateWeaponStats(testWeapon, { courage: 10, spirit: 5, grace: 6 });
    // 80 + 10 * 4/2 + 6 * 1/2 = 103
    expect(calc.finalDamage).toBe(103);
    expect(calc.requirementsMet).toBe(true);
  });

  it('returns base damage when requirements are not met', () => {
    const calc = calculateWeaponStats(testWeapon, { courage: 9, spirit: 30, grace: 30 });
    expect(calc.requirementsMet).toBe(false);
    expect(calc.finalDamage).toBe(80);
    expect(calc.bonusDamage).toBe(0);
  });

  it('caps pips at 5 after joinery', () => {
    const withJoinery = calculateWeaponStats(
      testWeapon,
      { courage: 20, spirit: 1, grace: 1 },
      { enabled: true, virtue: 'courage', tier: 3 }
    );
    // courage pips 4 + 3 -> capped at 5: 80 + 20*2.5 + 1*0.5 = 130.5
    expect(withJoinery.finalDamage).toBe(Math.round(130.5));
  });

  it('never exceeds the damage cap', () => {
    const calc = calculateWeaponStats(testWeapon, { courage: 60, spirit: 1, grace: 60 });
    expect(calc.finalDamage).toBe(140);
    expect(getWeaponMaxPossibleDamage(testWeapon)).toBe(140);
  });
});

describe('calculateArmorStats', () => {
  const piece = armor.find((p) => p.name === "Arbearer's Braes")!;

  it('applies floor(sum(virtue * pips) * 12 / 100) per defense', () => {
    const calc = calculateArmorStats(piece, { courage: 25, spirit: 1, grace: 1 });
    expect(calc.requirementsMet).toBe(true);
    expect(calc.physical).toBe(5 + Math.floor((25 * 3 * 12) / 100));
    expect(calc.magick).toBe(1 + Math.floor((25 * 1 * 12) / 100));
    expect(calc.stability).toBe(4 + Math.floor((25 * 2 * 12) / 100));
  });

  it('gives only base stats when requirements are not met', () => {
    const calc = calculateArmorStats(piece, { courage: 18, spirit: 1, grace: 1 });
    expect(calc.requirementsMet).toBe(false);
    expect(calc.total).toBe(10);
  });
});

describe('derived stats', () => {
  it('estimates life as 100 + 12C + 3S + 6G', () => {
    expect(estimateEnvoyLife({ courage: 10, spirit: 10, grace: 10 })).toBe(310);
  });

  it('caps spirit cooldown reduction at 90%', () => {
    expect(computeSpiritCdr(20)).toBeCloseTo(0.3);
    expect(computeSpiritCdr(60)).toBeCloseTo(0.9);
    expect(computeSpiritCdr(200)).toBeCloseTo(0.9);
    expect(computeSpiritCdr(-5)).toBe(0);
  });
});

describe('solveStatMaxerAsync', () => {
  const baseParams: StatMaxerParams = {
    totalPoints: 35,
    minReqs: { courage: 1, spirit: 1, grace: 1 },
    extStats: { courage: 0, spirit: 0, grace: 0 },
    targetObjective: 'armor',
    weapon: weapons[0],
    allowedTalismans: [NONE_TALISMAN, ...talismans],
    allowedArmor: armor,
    allowedWeapons: weapons,
    skews: { physical: 1, magick: 1, stability: 1 },
    joineryEnabled: true,
    pactEnabled: true,
    availablePactPoints: 6,
    pactPref: 'minimize'
  };

  it('returns null when the weapon requirements are unreachable', async () => {
    const res = await runSolver({ ...baseParams, totalPoints: 3, pactEnabled: false, allowedTalismans: [NONE_TALISMAN] });
    expect(res).toBeNull();
  });

  it('only picks armor whose requirements the build meets', async () => {
    for (const objective of ['armor', 'courage', 'spirit', 'grace'] as const) {
      const res = await runSolver({ ...baseParams, targetObjective: objective });
      expect(res).not.toBeNull();
      for (const p of [res!.armor.bestHelm, res!.armor.bestCuirass, res!.armor.bestLeggings]) {
        if (p) expect(p.calculated.requirementsMet).toBe(true);
      }
    }
  });

  it('skips armor with high base stats but unmet requirements', async () => {
    const zero = { courage: 0, spirit: 0, grace: 0 };
    const mk = (name: string, base: number, req: number): ArmorPiece => ({
      name,
      slot: 'Helm',
      set: name,
      baseStats: { physical: base, magick: base, stability: base },
      requirements: { courage: req, spirit: 0, grace: 0 },
      attunement: { physical: zero, magick: zero, stability: zero }
    });
    const res = await runSolver({
      ...baseParams,
      allowedArmor: [mk('Impossible Helm', 50, 999), mk('Plain Helm', 2, 0)]
    });
    expect(res!.armor.bestHelm?.piece.name).toBe('Plain Helm');
  });

  it('reports a joinery whose virtue matches the chosen joinery', async () => {
    const res = await runSolver(baseParams);
    const j = getJoineryList(true).find((x) => x.name === res!.optimalJoinery.name)!;
    expect(res!.optimalJoinery.virtue).toBe(j.virtue);
    expect(res!.optimalJoinery.calc?.finalDamage).toBe(
      calculateWeaponStats(
        res!.weapon,
        res!.totalStats,
        j.tier === 0 ? null : { enabled: true, virtue: j.virtue, tier: j.tier }
      ).finalDamage
    );
  });

  it('keeps allocation + talisman + pact + external stats consistent', async () => {
    const ext: VirtueSpread = { courage: 2, spirit: 0, grace: 1 };
    const res = await runSolver({ ...baseParams, extStats: ext, targetObjective: 'grace' });
    const sum = (k: keyof VirtueSpread) =>
      res!.allocation[k] + res!.talisman.stats[k] + res!.pact[k] + ext[k];
    expect(res!.totalStats).toEqual({ courage: sum('courage'), spirit: sum('spirit'), grace: sum('grace') });
    expect(res!.allocation.courage + res!.allocation.spirit + res!.allocation.grace).toBe(35);
    expect(res!.pact.cost).toBeLessThanOrEqual(6);
  });

  it('finds the brute-force maximum damage', async () => {
    const params: StatMaxerParams = { ...baseParams, weapon: testWeapon };
    const res = await runSolver({ ...params, targetObjective: 'spirit' });

    let best = -1;
    const joineries = getJoineryList(true);
    for (const pact of getPactCombinations(true, 6)) {
      for (const tl of params.allowedTalismans) {
        for (let c = 1; c <= 33; c++) {
          for (let s = 1; s <= 34 - c; s++) {
            const g = 35 - c - s;
            const stats = {
              courage: c + pact.courage + tl.stats.courage,
              spirit: s + pact.spirit + tl.stats.spirit,
              grace: g + pact.grace + tl.stats.grace
            };
            for (const j of joineries) {
              const calc = calculateWeaponStats(
                testWeapon,
                stats,
                j.tier === 0 ? null : { enabled: true, virtue: j.virtue, tier: j.tier }
              );
              if (calc.requirementsMet && calc.finalDamage > best) best = calc.finalDamage;
            }
          }
        }
      }
    }
    expect(res!.optimalJoinery.calc!.finalDamage).toBe(best);
  });
});
