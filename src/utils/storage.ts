import {
  EnvoyBudgetConfig,
  QuestVirtueChoice,
  SavedBuildPreset,
  Talisman,
  VirtueSpread,
  Weapon
} from '../types/soulframe';
import { DEFAULT_ENVOY_BUDGET, PACT_NODE_TIERS } from './calculator';

// Defensive parsing for data restored from localStorage. Anything that does
// not match the expected shape (old versions, manual edits, corruption) is
// dropped instead of crashing the render.

type Json = unknown;

function isObject(v: Json): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

function isFiniteNumber(v: Json): v is number {
  return typeof v === 'number' && Number.isFinite(v);
}

function isNonEmptyString(v: Json): v is string {
  return typeof v === 'string' && v.trim().length > 0;
}

export function readJson(key: string): Json {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function parseVirtueSpread(v: Json): VirtueSpread | null {
  if (!isObject(v)) return null;
  const { courage, spirit, grace } = v;
  if (!isFiniteNumber(courage) || !isFiniteNumber(spirit) || !isFiniteNumber(grace)) {
    return null;
  }
  return { courage, spirit, grace };
}

export function parseWeapon(v: Json): Weapon | null {
  if (!isObject(v)) return null;
  if (!isNonEmptyString(v.name)) return null;
  if (v.slot !== 'Weapon' && v.slot !== 'Sidearm') return null;
  const requirements = parseVirtueSpread(v.requirements);
  const attunement = parseVirtueSpread(v.attunement);
  if (!requirements || !attunement) return null;
  if (
    !isFiniteNumber(v.baseAttack) ||
    !isFiniteNumber(v.maxAttack) ||
    !isFiniteNumber(v.damageCap)
  ) {
    return null;
  }
  return {
    ...(v as unknown as Weapon),
    type: typeof v.type === 'string' ? v.type : 'Custom',
    moveset: typeof v.moveset === 'string' ? v.moveset : 'Custom',
    requirements,
    attunement
  };
}

export function parseTalisman(v: Json): Talisman | null {
  if (!isObject(v)) return null;
  if (!isNonEmptyString(v.name)) return null;
  const stats = parseVirtueSpread(v.stats);
  if (!stats) return null;
  return {
    ...(v as unknown as Talisman),
    slot: 'Talisman',
    set: typeof v.set === 'string' ? v.set : 'Custom',
    rarity: typeof v.rarity === 'string' ? v.rarity : 'Common',
    stats
  };
}

export function parsePreset(v: Json): SavedBuildPreset | null {
  if (!isObject(v)) return null;
  if (!isNonEmptyString(v.id) || !isNonEmptyString(v.name)) return null;
  if (v.mode !== 'allocator' && v.mode !== 'maxer') return null;
  const virtues = parseVirtueSpread(v.virtues);
  if (!virtues) return null;
  return {
    ...(v as unknown as SavedBuildPreset),
    createdAt: typeof v.createdAt === 'string' ? v.createdAt : new Date(0).toISOString(),
    virtues
  };
}

export function parseList<T>(v: Json, parseItem: (item: Json) => T | null): T[] {
  if (!Array.isArray(v)) return [];
  const out: T[] = [];
  for (const item of v) {
    const parsed = parseItem(item);
    if (parsed) out.push(parsed);
  }
  return out;
}

export function parseStringSet(v: Json): Set<string> {
  if (!Array.isArray(v)) return new Set();
  return new Set(v.filter((x): x is string => typeof x === 'string'));
}

const QUEST_CHOICES: QuestVirtueChoice[] = ['none', 'courage', 'spirit', 'grace'];
const PACT_NODE_BONUSES: number[] = PACT_NODE_TIERS.map((t) => t.bonus);

function parseQuest(v: Json): QuestVirtueChoice {
  return QUEST_CHOICES.includes(v as QuestVirtueChoice)
    ? (v as QuestVirtueChoice)
    : 'none';
}

function parsePactNode(v: Json): number {
  const n = Number(v);
  return PACT_NODE_BONUSES.includes(n) ? n : 0;
}

export function parseEnvoyBudget(v: Json): EnvoyBudgetConfig {
  if (!isObject(v)) return DEFAULT_ENVOY_BUDGET;
  const quests = isObject(v.quests) ? v.quests : {};
  const pactNodes = isObject(v.pactNodes) ? v.pactNodes : {};
  const elixirs = isObject(v.elixirs) ? v.elixirs : {};
  return {
    envoyLevel: Math.max(1, Math.min(19, Math.round(Number(v.envoyLevel)) || 19)),
    quests: {
      wolf: parseQuest(quests.wolf),
      bear: parseQuest(quests.bear),
      // "stag" was the key used by older versions of the app
      inquisitor: parseQuest(quests.inquisitor ?? quests.stag)
    },
    pactNodes: {
      courage: parsePactNode(pactNodes.courage),
      spirit: parsePactNode(pactNodes.spirit),
      grace: parsePactNode(pactNodes.grace)
    },
    elixirs: {
      courage: Boolean(elixirs.courage),
      spirit: Boolean(elixirs.spirit),
      grace: Boolean(elixirs.grace)
    }
  };
}
