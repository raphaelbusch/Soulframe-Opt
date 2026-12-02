import { describe, expect, it } from 'vitest';
import { DEFAULT_ENVOY_BUDGET } from './calculator';
import {
  parseEnvoyBudget,
  parseList,
  parsePreset,
  parseStringSet,
  parseTalisman,
  parseWeapon
} from './storage';

const validWeapon = {
  name: 'My Blade',
  slot: 'Weapon',
  type: 'Sword',
  moveset: 'Custom',
  requirements: { courage: 10, spirit: 0, grace: 0 },
  attunement: { courage: 3, spirit: 0, grace: 0 },
  baseAttack: 40,
  maxAttack: 80,
  damageCap: 150,
  isCustom: true
};

describe('storage parsers', () => {
  it('keeps valid weapons and drops malformed ones', () => {
    const list = parseList(
      [
        validWeapon,
        { ...validWeapon, slot: 'Shield' },
        { ...validWeapon, requirements: null },
        { ...validWeapon, maxAttack: 'lots' },
        'garbage',
        null
      ],
      parseWeapon
    );
    expect(list).toHaveLength(1);
    expect(list[0].name).toBe('My Blade');
  });

  it('returns an empty list for non-array input', () => {
    expect(parseList({ foo: 1 }, parseWeapon)).toEqual([]);
    expect(parseList(null, parseTalisman)).toEqual([]);
  });

  it('fills talisman defaults', () => {
    const t = parseTalisman({ name: 'Charm', stats: { courage: 1, spirit: 2, grace: 0 } });
    expect(t).toMatchObject({ slot: 'Talisman', set: 'Custom', rarity: 'Common' });
    expect(parseTalisman({ name: 'Charm', stats: { courage: 1 } })).toBeNull();
  });

  it('validates presets', () => {
    expect(
      parsePreset({ id: 'a', name: 'Build', mode: 'maxer', virtues: { courage: 1, spirit: 1, grace: 1 } })
    ).not.toBeNull();
    expect(parsePreset({ id: 'a', name: 'Build', mode: 'other', virtues: { courage: 1, spirit: 1, grace: 1 } })).toBeNull();
  });

  it('builds a string set ignoring non-strings', () => {
    expect([...parseStringSet(['a', 1, 'b', null])]).toEqual(['a', 'b']);
  });

  it('sanitizes the envoy budget', () => {
    expect(parseEnvoyBudget(null)).toEqual(DEFAULT_ENVOY_BUDGET);
    const b = parseEnvoyBudget({
      envoyLevel: 50,
      quests: { wolf: 'courage', bear: 'banana', stag: 'grace' },
      pactNodes: { courage: 6, spirit: 4, grace: '3' },
      elixirs: { spirit: 1 }
    });
    expect(b.envoyLevel).toBe(19);
    expect(b.quests).toEqual({ wolf: 'courage', bear: 'none', inquisitor: 'grace' });
    expect(b.pactNodes).toEqual({ courage: 6, spirit: 0, grace: 3 });
    expect(b.elixirs).toEqual({ courage: false, spirit: true, grace: false });
  });
});
