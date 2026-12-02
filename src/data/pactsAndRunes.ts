import { Pact, Rune } from '../types/soulframe';
import { computeSpiritCdr } from '../utils/calculator';

// Spirit cooldown reduction formula lives in utils/calculator.ts (computeSpiritCdr).
function computeCooldown(
  baseSeconds: number,
  spirit: number,
  scalesWithSpirit = true
): number {
  if (!scalesWithSpirit || baseSeconds <= 0) return baseSeconds;
  const reduction = computeSpiritCdr(spirit);
  return Math.round(baseSeconds * (1 - reduction) * 10) / 10;
}

export const PACTS: Pact[] = [
  {
    id: 'ode-shrike',
    name: 'Ode Shrike',
    titlePt: 'Pacto do Caçador Ode',
    titleEn: 'Ode Trapper Pact',
    primaryVirtue: 'grace',
    patch: 'P17',
    arcanics: [
      {
        name: 'Leywiles',
        virtue: 'courage',
        typePt: 'Armadilha / Sangramento',
        typeEn: 'AoE Trap / Bleed',
        descriptionPt:
          'Lança granada que ergue 4 fileiras de espinhos (3, 5, 7, 9) do solo causando dano e Sangramento garantido.',
        descriptionEn:
          'Throws a grenade deploying 4 rows of ground spikes (3, 5, 7, 9), dealing damage and guaranteed Bleed.',
        computeStats: ({ virtues, lang = 'en' }) => {
          const dmg = Math.round(
            70 + 1.4 * virtues.courage + 0.25 * (virtues.spirit + virtues.grace)
          );
          return {
            damageLabelPt: 'Dano por Espinho',
            damageLabelEn: 'Damage per Spike',
            damageValue: `${dmg} dmg`,
            buffLabelPt: 'Status',
            buffLabelEn: 'Status',
            buffValue: '100% Bleed',
            durationValue: lang === 'pt' ? 'Instantânea / Armadilha' : 'Instant / Trap',
            cooldownBase: 10,
            cooldownEffective: 10,
            cooldownNotePt: 'Recarga fixa (não escala com Spirit)',
            cooldownNoteEn: 'Fixed cooldown (unaffected by Spirit)',
            formulaText: '70 + 1.4 × Courage'
          };
        }
      },
      {
        name: 'Skyward Swike',
        virtue: 'spirit',
        typePt: 'Controle / Voltaico',
        typeEn: 'Tether / Voltaic',
        descriptionPt:
          'Prende o alvo a um Balão Celeste aplicando dano Voltaico e vulnerabilidade a ataques.',
        descriptionEn:
          'Tethers an enemy to a Skyward Lantern, inflicting Voltaic damage and Vulnerability.',
        computeStats: ({ virtues, lang = 'en' }) => {
          const dmg = Math.round(55 + 1.6 * virtues.spirit);
          const dur = (6 + 0.12 * virtues.spirit).toFixed(1);
          const vuln = Math.round(15 + 0.4 * virtues.spirit);
          return {
            damageLabelPt: 'Dano Voltaico',
            damageLabelEn: 'Voltaic Damage',
            damageValue: `${dmg} dmg`,
            buffLabelPt: 'Vulnerabilidade',
            buffLabelEn: 'Vulnerability',
            buffValue: lang === 'pt' ? `+${vuln}% dano sofrido` : `+${vuln}% dmg taken`,
            durationValue: `${dur}s`,
            cooldownBase: 20,
            cooldownEffective: computeCooldown(20, virtues.spirit),
            formulaText: '55 + 1.6 × Spirit · Dur 6 + 0.12 × S'
          };
        }
      },
      {
        name: 'Shacklebolt',
        virtue: 'grace',
        typePt: 'Corrente / Dano Compartilhado',
        typeEn: 'Chain / Shared Damage',
        descriptionPt:
          'Acorrenta até 6 inimigos próximos; golpes em um alvo replicam dano Voltaico nos demais.',
        descriptionEn:
          'Chains up to 6 nearby foes; hits on one enemy replicate Voltaic damage across linked targets.',
        computeStats: ({ virtues, lang = 'en' }) => {
          const sharePct =
            Math.round(
              (45 + 0.9 * virtues.grace + 0.15 * (virtues.courage + virtues.spirit)) *
                10
            ) / 10;
          const dur = (
            10 +
            0.2 * virtues.grace +
            0.04 * (virtues.courage + virtues.spirit)
          ).toFixed(1);
          return {
            damageLabelPt: 'Dano Replicado',
            damageLabelEn: 'Shared Hit Damage',
            damageValue: `${sharePct}%`,
            buffLabelPt: 'Alvos Máx.',
            buffLabelEn: 'Max Targets',
            buffValue: lang === 'pt' ? 'Até 6 inimigos' : 'Up to 6 foes',
            durationValue: `${dur}s`,
            cooldownBase: 15,
            cooldownEffective: computeCooldown(15, virtues.spirit),
            formulaText: '45% + 0.9% × Grace · Dur 10 + 0.2 × G'
          };
        }
      }
    ],
    passives: [
      {
        name: "Poacher's Gambit",
        effectPt: 'Amplifica dano em alvos presos ou atingidos por armadilhas.',
        effectEn: 'Increases damage dealt to snared or trapped targets.'
      },
      {
        name: 'Guiling Eye',
        effectPt: 'Melhora precisão e efeito cascata em pontos fracos / cabeça.',
        effectEn: 'Enhances weakspot and headshot cascade interactions.'
      }
    ],
    notesPt:
      'Adicionado no Preludes 17 (Verse of the Veilands). Chute neutro salta para trás lançando granada Voltaica.',
    notesEn:
      'Added in Preludes 17 (Verse of the Veilands). Neutral kick leaps backward throwing a Voltaic stun grenade.'
  },
  {
    id: 'the-duelo',
    name: 'The Duelo',
    titlePt: 'Pacto da Duelista (Mestra Carmo)',
    titleEn: 'Duelist Pact (Mestra Carmo)',
    primaryVirtue: 'grace',
    patch: 'P14',
    arcanics: [
      {
        name: 'Flintlock',
        virtue: 'courage',
        typePt: 'Projétil Perfurante / AoE',
        typeEn: 'Piercing Shot / AoE',
        descriptionPt:
          'Disparo de pistola arcânica que atravessa inimigos ignorando 50% da Armadura, acerta pontos fracos e detona ao atingir superfícies.',
        descriptionEn:
          'Piercing pistol shot ignoring 50% Enemy Armour, capable of headshots/stealth hits, and detonating for 1/3 AoE damage on impact.',
        computeStats: ({ virtues, lang = 'en' }) => {
          const dmg = Math.round(
            200 + 4 * virtues.courage + 0.5 * (virtues.grace + virtues.spirit)
          );
          const aoeDmg = Math.round(dmg / 3);
          return {
            damageLabelPt: 'Dano Direto',
            damageLabelEn: 'Direct Shot Damage',
            damageValue: `${dmg} dmg`,
            buffLabelPt: 'Explosão AoE',
            buffLabelEn: 'Surface AoE',
            buffValue:
              lang === 'pt'
                ? `${aoeDmg} dmg · Ignora 50% Arm.`
                : `${aoeDmg} dmg · Ignores 50% Arm.`,
            durationValue: lang === 'pt' ? 'Instantânea' : 'Instant',
            cooldownBase: 13,
            cooldownEffective: computeCooldown(13, virtues.spirit),
            formulaText: '200 + 4 × Courage'
          };
        }
      },
      {
        name: 'Bravada',
        virtue: 'spirit',
        typePt: 'Buff de Virtude / Lentidão AoE',
        typeEn: 'Virtue Buff / AoE Slow',
        descriptionPt:
          'Aumenta a maior Virtude sua e do grupo e desacelera todas as ações dos inimigos próximos em 50%.',
        descriptionEn:
          'Boosts your and nearby allies highest Virtue while inflicting a 0.5x action Slow on enemies in an expanding radius.',
        computeStats: ({ virtues, lang = 'en' }) => {
          const buffPct = Math.round(
            20 *
              (1 +
                0.02 * virtues.spirit +
                0.004 * (virtues.courage + virtues.grace)) *
              10
          ) / 10;
          const dur = (25 + virtues.spirit * 0.5).toFixed(1);
          const slowDur = (15 + virtues.spirit * 0.3).toFixed(1);
          return {
            damageLabelPt: 'Bônus Maior Virtude',
            damageLabelEn: 'Top Virtue Boost',
            damageValue: `+${buffPct}%`,
            buffLabelPt: 'Slow Inimigo (0.5x)',
            buffLabelEn: 'Enemy Slow (0.5x)',
            buffValue: lang === 'pt' ? `${slowDur}s duração` : `${slowDur}s slow`,
            durationValue: `${dur}s`,
            cooldownBase: 58,
            cooldownEffective: computeCooldown(58, virtues.spirit),
            formulaText: '20% × (1 + 0.02 × S) · Dur 25 + 0.5 × S'
          };
        }
      },
      {
        name: 'Duo Duelo',
        virtue: 'grace',
        typePt: 'Clone Espectral / Ataque Duplo',
        typeEn: 'Spectral Clone / Double Strike',
        descriptionPt:
          'Invoca um clone espectral que imita todos os seus ataques (incluindo Flintlock), acumulando efeitos de status simultaneamente.',
        descriptionEn:
          'Spawns a spectral clone mimicking every attack in short succession (including Flintlock) and stacking status effects independently.',
        computeStats: ({ virtues, lang = 'en' }) => {
          const mult =
            0.4 +
            virtues.grace * 0.008 +
            (virtues.courage + virtues.spirit) * 0.0015;
          const pct = Math.round(mult * 1000) / 10;
          const dur = (20 + virtues.grace * 0.4).toFixed(1);
          return {
            damageLabelPt: 'Dano do Clone',
            damageLabelEn: 'Clone Mimic Damage',
            damageValue: `${pct}% (${mult.toFixed(2)}x)`,
            buffLabelPt: 'Sinergia',
            buffLabelEn: 'Synergy',
            buffValue: lang === 'pt' ? '2x Acúmulo de Status' : '2x Status Stacking',
            durationValue: `${dur}s`,
            cooldownBase: 39,
            cooldownEffective: computeCooldown(39, virtues.spirit),
            formulaText: '0.4 + 0.008 × Grace · Dur 20 + 0.4 × G'
          };
        }
      }
    ],
    passives: [
      {
        name: 'Chamariz',
        effectPt: 'Esquivar cria um chamariz espectral que atrai a atenção inimiga.',
        effectEn: 'Dodging leaves a clone decoy that draws enemy aggro.'
      },
      {
        name: 'Olho por Olho',
        effectPt: 'Concede chance aos ataques com arma de aplicar Sangramento.',
        effectEn: 'Grants weapon attacks a chance to inflict Bleed.'
      }
    ],
    notesPt:
      'Desbloqueado na fábula "The Wreck of Mestra Carmo" (Preludes 14). Forte sinergia com Rapieiras e builds Grace.',
    notesEn:
      'Unlocked in "The Wreck of Mestra Carmo" Fable (Preludes 14). Strong synergy with Rapiers and Grace builds.'
  },
  {
    id: 'tethren',
    name: 'Tethren',
    titlePt: 'Pacto Inicial de Coragem',
    titleEn: 'Starter Courage Pact',
    primaryVirtue: 'courage',
    patch: 'P9',
    arcanics: [
      {
        name: 'Fellust',
        virtue: 'courage',
        typePt: 'Buff de Arma Cumulativo',
        typeEn: 'Cumulative Self Buff',
        descriptionPt:
          'Consome o medidor de Coragem para multiplicar acumulativamente o dano a cada golpe certeiro (até 5x o dano base).',
        descriptionEn:
          'Consumes Courage gauge to cumulatively increase weapon damage per consecutive hit (up to 5x base).',
        computeStats: ({ virtues, lang = 'en' }) => {
          const perHitPct = Math.round((15 + 0.8 * virtues.courage) * 10) / 10;
          const maxBonusPct = Math.min(400, Math.round(150 + virtues.courage * 5));
          return {
            damageLabelPt: 'Aumento p/ Golpe',
            damageLabelEn: 'Bonus per Hit',
            damageValue: `+${perHitPct}%`,
            buffLabelPt: 'Teto Cumulativo',
            buffLabelEn: 'Max Ramp Cap',
            buffValue:
              lang === 'pt'
                ? `Até +${maxBonusPct}% (5x base)`
                : `Up to +${maxBonusPct}% (5x base)`,
            durationValue:
              lang === 'pt' ? 'Até errar / cargas' : 'Until miss / stacks',
            cooldownBase: 30,
            cooldownEffective: computeCooldown(30, virtues.spirit),
            formulaText:
              lang === 'pt'
                ? 'Escala com Courage (teto 5x base)'
                : 'Scales with Courage (5x base cap)'
          };
        }
      },
      {
        name: 'Call of Ancients',
        virtue: 'spirit',
        typePt: 'Buff de Dano & Armadura',
        typeEn: 'Damage & Armour Buff',
        descriptionPt:
          'Atrai inimigos próximos, multiplica o dano da arma (aditivo com Fellust) e concede +25 de Armadura fixa.',
        descriptionEn:
          'Aggroes nearby enemies, multiplies weapon damage (additive with Fellust), and grants +25 flat Armour.',
        computeStats: ({ virtues }) => {
          const mult =
            1.42 +
            virtues.spirit * 0.0077 +
            (virtues.courage + virtues.grace) * 0.0015;
          const bonusPct = Math.round((mult - 1) * 1000) / 10;
          const dur = (26 + 0.4 * virtues.spirit).toFixed(1);
          return {
            damageLabelPt: 'Aumento de Dano',
            damageLabelEn: 'Weapon Damage Boost',
            damageValue: `+${bonusPct}% (${mult.toFixed(2)}x)`,
            buffLabelPt: 'Defesa Extra',
            buffLabelEn: 'Bonus Armour',
            buffValue: '+25 Armour',
            durationValue: `${dur}s`,
            cooldownBase: 28,
            cooldownEffective: computeCooldown(28, virtues.spirit),
            formulaText: '1.42 + 0.0077 × Spirit · Dur 26 + 0.4 × S'
          };
        }
      },
      {
        name: 'Clash',
        virtue: 'grace',
        typePt: 'Onda de Choque / Estabilidade',
        typeEn: 'Shockwave / Stability Buff',
        descriptionPt:
          'Onda de choque que causa alto Stagger ao redor e garante +20 de Estabilidade fixa.',
        descriptionEn:
          'Shockwave dealing heavy Stagger to nearby foes and granting +20 flat Stability.',
        computeStats: ({ virtues, lang = 'en' }) => {
          const stagger = Math.round(
            210 *
              (1 +
                0.02 * virtues.grace +
                0.004 * (virtues.courage + virtues.spirit))
          );
          return {
            damageLabelPt: 'Dano de Stagger',
            damageLabelEn: 'Stagger Shockwave',
            damageValue: `${stagger} stagger`,
            buffLabelPt: 'Estabilidade',
            buffLabelEn: 'Stability Buff',
            buffValue: '+20 Stability',
            durationValue: lang === 'pt' ? '26.0s (fixa)' : '26.0s (fixed)',
            cooldownBase: 20,
            cooldownEffective: computeCooldown(20, virtues.spirit),
            formulaText:
              lang === 'pt'
                ? '210 × (1 + 0.02 × Grace) · Dur fixa 26s'
                : '210 × (1 + 0.02 × Grace) · Fixed 26s dur'
          };
        }
      }
    ],
    passives: [
      {
        name: 'Conqueror',
        effectPt: 'Recupera Vida ao derrotar inimigos em combate.',
        effectEn: 'Restores Life when slaying enemies in combat.'
      },
      {
        name: 'Last Stand',
        effectPt: 'Aumenta dano quando a Vida do Envoy está baixa.',
        effectEn: 'Increases damage output while Envoy Life is low.'
      }
    ],
    notesPt:
      'Excelente sinergia com armas pesadas, espadas longas e builds focadas em Vida/Courage.',
    notesEn:
      'Strong synergy with Heavy weapons, Long Blades, and high-Life Courage builds.'
  },
  {
    id: 'sirin',
    name: 'Sirin',
    titlePt: 'Pacto Inicial de Graça',
    titleEn: 'Starter Grace Pact',
    primaryVirtue: 'grace',
    patch: 'P9',
    arcanics: [
      {
        name: 'Picktrix Powder',
        virtue: 'courage',
        typePt: 'Cegueira AoE / Stagger',
        typeEn: 'AoE Blind / Stagger',
        descriptionPt:
          'Lança pó explosivo em área que cega inimigos e aumenta vulnerabilidade a Stagger e finalizações.',
        descriptionEn:
          'Throws blinding powder dealing AoE hit and amplifying Stagger taken by enemies.',
        computeStats: ({ virtues, lang = 'en' }) => {
          const dur = (
            5 +
            0.1 * virtues.courage +
            0.05 * (virtues.grace + virtues.spirit)
          ).toFixed(1);
          return {
            damageLabelPt: 'Dano Inicial AoE',
            damageLabelEn: 'Initial AoE Damage',
            damageValue: lang === 'pt' ? '20 dmg (fixo)' : '20 dmg (flat)',
            buffLabelPt: 'Efeito',
            buffLabelEn: 'Debuff',
            buffValue: lang === 'pt' ? 'Cegueira + Stagger' : 'Blind + Stagger',
            durationValue: `${dur}s`,
            cooldownBase: 15,
            cooldownEffective: computeCooldown(15, virtues.spirit),
            formulaText: '20 dmg · Dur 5 + 0.1 × C (+G/S)'
          };
        }
      },
      {
        name: 'Trick of the Light',
        virtue: 'spirit',
        typePt: 'Isca Explosiva AoE',
        typeEn: 'Explosive Decoy',
        descriptionPt:
          'Dispara flecha que invoca um chamariz explosivo atraindo inimigos e causando dano Perfurante.',
        descriptionEn:
          'Summons an explosive decoy at arrow impact drawing aggro and detonating for Sharp damage.',
        computeStats: ({ virtues, lang = 'en' }) => {
          const dmg = Math.round(
            125 + 2.5 * virtues.spirit + 0.4 * (virtues.grace + virtues.courage)
          );
          const dur = (6 + 0.12 * virtues.spirit).toFixed(1);
          return {
            damageLabelPt: 'Dano da Explosão',
            damageLabelEn: 'Explosion Damage',
            damageValue: `${dmg} dmg`,
            buffLabelPt: 'Impacto Flecha',
            buffLabelEn: 'Arrow Hit',
            buffValue: lang === 'pt' ? '20 dmg (fixo)' : '20 dmg (flat)',
            durationValue: `${dur}s auto`,
            cooldownBase: 22,
            cooldownEffective: computeCooldown(22, virtues.spirit),
            formulaText: '125 + 2.5 × Spirit · Dur 6 + 0.12 × S'
          };
        }
      },
      {
        name: 'Glamour',
        virtue: 'grace',
        typePt: 'Invisibilidade / Furtividade',
        typeEn: 'Stealth / Transformation',
        descriptionPt:
          'Transforma o Envoy em mariposas noturnas concedendo invisibilidade e abertura para golpes furtivos.',
        descriptionEn:
          'Transforms Envoy into nightmoth butterflies granting invisibility for sneak attacks.',
        computeStats: ({ virtues, lang = 'en' }) => {
          const dur = (
            5 +
            0.1 * virtues.grace +
            0.025 * (virtues.courage + virtues.spirit)
          ).toFixed(1);
          return {
            damageLabelPt: 'Bônus Furtivo',
            damageLabelEn: 'Stealth Opening',
            damageValue: 'Sneak / Finisher',
            buffLabelPt: 'Estado',
            buffLabelEn: 'State',
            buffValue: lang === 'pt' ? 'Invisibilidade' : 'Invisibility',
            durationValue: `${dur}s`,
            cooldownBase: 20,
            cooldownEffective: computeCooldown(20, virtues.spirit),
            formulaText: 'Dur 5 + 0.1 × Grace'
          };
        }
      }
    ],
    passives: [
      {
        name: 'Shroud',
        effectPt: 'Reduz detecção inimiga durante furtividade.',
        effectEn: 'Reduces enemy detection range while sneaking.'
      },
      {
        name: 'Fleetfoot',
        effectPt: 'Aumenta mobilidade e agilidade em esquivas.',
        effectEn: 'Increases movement agility and dodge responsiveness.'
      }
    ],
    notesPt:
      'Ideal para Arcos, Lâminas Curtas, Rapieiras e builds ágeis com Grace.',
    notesEn: 'Ideal for Bows, Short Blades, Rapiers, and agile Grace builds.'
  },
  {
    id: 'oscelda',
    name: 'Oscelda',
    titlePt: 'Pacto Inicial de Espírito',
    titleEn: 'Starter Spirit Pact',
    primaryVirtue: 'spirit',
    patch: 'P9',
    arcanics: [
      {
        name: 'Bestone',
        virtue: 'courage',
        typePt: 'Petrificação AoE',
        typeEn: 'AoE Petrify',
        descriptionPt:
          'Petrifica inimigos na área; quebrar a petrificação com ataques causa dano extra amplificado.',
        descriptionEn:
          'Petrifies enemies in area; shattering petrified targets deals amplified bonus damage.',
        computeStats: ({ virtues, lang = 'en' }) => {
          const dur = (6 + 0.12 * virtues.courage + 0.04 * virtues.spirit).toFixed(1);
          const shatterBonus = Math.round(35 + 0.8 * virtues.spirit);
          return {
            damageLabelPt: 'Quebra de Pedra',
            damageLabelEn: 'Shatter Bonus',
            damageValue: `+${shatterBonus}% dmg`,
            buffLabelPt: 'Controle',
            buffLabelEn: 'CC',
            buffValue: lang === 'pt' ? 'Petrifica alvos' : 'Petrifies foes',
            durationValue: `${dur}s`,
            cooldownBase: 16,
            cooldownEffective: computeCooldown(16, virtues.spirit),
            formulaText:
              lang === 'pt'
                ? 'Cooldown base 16s · Escala Spirit/Courage'
                : 'Base 16s CD · Scales Spirit/Courage'
          };
        }
      },
      {
        name: 'Elderbloom',
        virtue: 'spirit',
        typePt: 'Cura em Área',
        typeEn: 'AoE Healing Sanctuary',
        descriptionPt:
          'Planta uma semente de pólen curativo que restaura Vida continuamente para Envoys na nuvem.',
        descriptionEn:
          'Reaps an Elderbloom seed restoring Life continuously to Envoys inside its pollen cloud.',
        computeStats: ({ virtues }) => {
          const healPerSec = Math.round((8 + 0.35 * virtues.spirit) * 10) / 10;
          const dur = (16.5 + 0.3 * virtues.spirit).toFixed(1);
          return {
            damageLabelPt: 'Cura Estimada',
            damageLabelEn: 'Estimated Healing',
            damageValue: `~${healPerSec} HP/s`,
            buffLabelPt: 'Cura Total',
            buffLabelEn: 'Total Healing',
            buffValue: `~${Math.round(healPerSec * parseFloat(dur))} HP`,
            durationValue: `${dur}s`,
            cooldownBase: 24,
            cooldownEffective: computeCooldown(24, virtues.spirit),
            formulaText: 'Dur 16.5 + 0.3 × Spirit'
          };
        }
      },
      {
        name: 'Phantom Flock',
        virtue: 'grace',
        typePt: 'Projéteis / Stagger',
        typeEn: 'Seeking Birds / Stagger',
        descriptionPt:
          'Invoca um bando espectral que ataca continuamente causando dano e stagger no alvo e ao redor.',
        descriptionEn:
          'Summons phantom songbirds dealing repeated hits and stagger around the target.',
        computeStats: ({ virtues }) => {
          const maxTick = Math.round(125 + 2 * virtues.grace);
          const dur = (
            8.5 *
            (1 + 0.02 * virtues.grace + 0.004 * (virtues.courage + virtues.spirit))
          ).toFixed(1);
          return {
            damageLabelPt: 'Dano Máx. p/ Tick',
            damageLabelEn: 'Peak Tick Damage',
            damageValue: `10–${maxTick} dmg`,
            buffLabelPt: 'Ponto-cego',
            buffLabelEn: 'Point-blank',
            buffValue: '40 base dmg',
            durationValue: `${dur}s`,
            cooldownBase: 20,
            cooldownEffective: computeCooldown(20, virtues.spirit),
            formulaText: 'Max 125 + 2 × Grace · Dur 8.5 × (1 + 0.02 × G)'
          };
        }
      }
    ],
    passives: [
      {
        name: 'Tendril',
        effectPt: 'Aprimora efeitos de controle e regeneração Arcânica.',
        effectEn: 'Enhances crowd control and Arcanic sustain.'
      },
      {
        name: 'Warden',
        effectPt: 'Concede resistência extra enquanto habilidades estão ativas.',
        effectEn: 'Provides defensive resilience during active Arcanics.'
      }
    ],
    notesPt:
      'Sinergia direta com armas Magick (Cajados e Wrist Casters) e menor recarga via Spirit.',
    notesEn:
      'Direct synergy with Magick weapons (Staffs and Wrist Casters) and Spirit cooldown reduction.'
  },
  {
    id: 'orengall',
    name: 'Orengall',
    titlePt: 'Pacto da Loba Omen',
    titleEn: 'Omen Shewolf Pact',
    primaryVirtue: 'grace',
    patch: 'P8',
    arcanics: [
      {
        name: 'Werewalker',
        virtue: 'courage',
        typePt: 'Transformação Lupina',
        typeEn: 'Wolf Form',
        descriptionPt:
          'Assume forma de lobo espectral com ataques rápidos de garra (150) e finalizador de 1.000 de dano.',
        descriptionEn:
          'Shifts into spectral wolf form with 150-dmg claw strikes and a 1,000-dmg special finisher.',
        computeStats: ({ virtues, lang = 'en' }) => {
          const dur = (
            40 +
            0.8 * virtues.courage +
            0.15 * (virtues.spirit + virtues.grace)
          ).toFixed(1);
          return {
            damageLabelPt: 'Golpe / Finalizador',
            damageLabelEn: 'Claw / Finisher',
            damageValue: '150 / 1000 dmg',
            buffLabelPt: 'Desarmado Base',
            buffLabelEn: 'Base Unarmed',
            buffValue:
              lang === 'pt' ? '54 dmg (padrão 34)' : '54 dmg (default 34)',
            durationValue: `${dur}s`,
            cooldownBase: 30,
            cooldownEffective: 30,
            cooldownNotePt: 'Recarga fixa (não escala com Spirit)',
            cooldownNoteEn: 'Fixed cooldown (unaffected by Spirit)',
            formulaText:
              lang === 'pt'
                ? 'Dur 40 + 0.8 × Courage (dano fixo)'
                : 'Dur 40 + 0.8 × Courage (flat dmg)'
          };
        }
      },
      {
        name: 'Packhunter',
        virtue: 'spirit',
        typePt: 'Invocação de Lobos',
        typeEn: 'Wolf Summon',
        descriptionPt:
          'Invoca lobos espectrais que atacam inimigos (~53 mordida / ~322 patada) e ganham +50 dano por lobo extra.',
        descriptionEn:
          'Summons spectral wolves (~53 bite / ~322 swipe), gaining +50 damage per extra wolf.',
        computeStats: ({ virtues, lang = 'en' }) => {
          const dur = (
            145 +
            2.9 * virtues.spirit +
            0.4 * (virtues.courage + virtues.grace)
          ).toFixed(1);
          return {
            damageLabelPt: 'Mordida / Patada',
            damageLabelEn: 'Bite / Swipe',
            damageValue: '~53 / ~322 dmg',
            buffLabelPt: 'Escala Matilha',
            buffLabelEn: 'Pack Scaling',
            buffValue:
              lang === 'pt' ? '+50 dmg / lobo extra' : '+50 dmg / extra wolf',
            durationValue: `${dur}s`,
            cooldownBase: 25,
            cooldownEffective: computeCooldown(25, virtues.spirit),
            formulaText: 'Dur 145 + 2.9 × Spirit'
          };
        }
      },
      {
        name: 'Howl',
        virtue: 'grace',
        typePt: 'Buff de Grace & Smite',
        typeEn: 'Grace & Smite Buff',
        descriptionPt:
          'Uivo que concede Grace bônus ao grupo, multiplica chance de Smite e cura lobos invocados.',
        descriptionEn:
          'Howl adding bonus Grace to allies, multiplying weapon Smite chance, and healing summoned wolves.',
        computeStats: ({ virtues, lang = 'en' }) => {
          const bonusGrace = Math.round((6 + 0.12 * virtues.grace) * 10) / 10;
          const smiteMult = (1.4 + 0.008 * virtues.grace).toFixed(2);
          return {
            damageLabelPt: 'Chance de Smite',
            damageLabelEn: 'Smite Multiplier',
            damageValue: `${smiteMult}x`,
            buffLabelPt: 'Bônus de Grace',
            buffLabelEn: 'Bonus Grace',
            buffValue: `+${bonusGrace} Grace`,
            durationValue: lang === 'pt' ? '30.0s (fixa)' : '30.0s (fixed)',
            cooldownBase: 30,
            cooldownEffective: computeCooldown(30, virtues.spirit),
            formulaText: '+[6 + 0.12×G] Grace · [1.4 + 0.008×G]x Smite'
          };
        }
      }
    ],
    passives: [
      {
        name: 'Feral',
        effectPt: 'Chance de Orengall saltar e abater instantaneamente inimigos comuns.',
        effectEn: 'Chance for Orengall to leap in and instantly slay non-boss foes.'
      },
      {
        name: 'Soulbound',
        effectPt: 'Fortalece vínculo com ataques desarmados e forma lupina.',
        effectEn: 'Empowers unarmed strikes and Werewalker wolf form.'
      }
    ],
    notesPt:
      'Adicionado no Preludes 8 (Shewolf Snared). Inclui chute de garras espectrais (54 base desarmado).',
    notesEn:
      'Added in Preludes 8 (Shewolf Snared). Features spectral claw kick (54 base unarmed).'
  },
  {
    id: 'ode-tempest',
    name: 'Ode Tempest',
    titlePt: 'Pacto Tecnológico Ode',
    titleEn: 'Ode Voltaic Tech Pact',
    primaryVirtue: 'courage',
    patch: 'P8',
    arcanics: [
      {
        name: 'Seismor',
        virtue: 'courage',
        typePt: 'Esfera Sísmica / Explosão',
        typeEn: 'Rolling Sphere / Explosion',
        descriptionPt:
          'Lança uma esfera Ode que rola atropelando inimigos (55+ dano contínuo ignorando Armadura) e explode no fim do trajeto.',
        descriptionEn:
          'Sends forth a rolling Ode sphere dealing armour-ignoring contact ticks (55+5/tick) and exploding for 100 Sharp AoE.',
        computeStats: ({ virtues, lang = 'en' }) => {
          const dist = (13 + virtues.courage / 5).toFixed(1);
          return {
            damageLabelPt: 'Contato / Explosão',
            damageLabelEn: 'Contact / Explosion',
            damageValue: '55+5/tick · 100 AoE',
            buffLabelPt: 'Alcance',
            buffLabelEn: 'Travel Distance',
            buffValue: `${dist}m`,
            durationValue: lang === 'pt' ? 'Instantânea' : 'Instant',
            cooldownBase: 20,
            cooldownEffective: computeCooldown(20, virtues.spirit),
            formulaText: 'Dist 13 + Courage / 5 · Ignores Armour'
          };
        }
      },
      {
        name: 'Astra Sphere',
        virtue: 'spirit',
        typePt: 'Zona de Stagger / Voltaica',
        typeEn: 'Stagger Zone / Voltaic',
        descriptionPt:
          'Cria uma tempestade Ode que aplica dano de Stagger e multiplica todo Stagger sofrido pelos inimigos dentro da área.',
        descriptionEn:
          'Creates a storm zone inflicting Stagger and multiplying incoming Stagger damage on enemies.',
        computeStats: ({ virtues, lang = 'en' }) => {
          const stagger = Math.round(170 * (1 + 0.02 * virtues.spirit));
          const mult = (2.6 * (1 + 0.02 * virtues.spirit)).toFixed(2);
          return {
            damageLabelPt: 'Stagger Inicial',
            damageLabelEn: 'Initial Stagger',
            damageValue: `${stagger} stagger`,
            buffLabelPt: 'Mult. de Stagger',
            buffLabelEn: 'Stagger Taken Mult.',
            buffValue: `${mult}x`,
            durationValue: lang === 'pt' ? '15.0s (fixa)' : '15.0s (fixed)',
            cooldownBase: 45,
            cooldownEffective: computeCooldown(45, virtues.spirit),
            formulaText: '170 × (1 + 0.02×S) · Fixed 15s zone'
          };
        }
      },
      {
        name: 'Atmos Sphere',
        virtue: 'neutral',
        typePt: 'Escudo Orbitante / Reflexão',
        typeEn: 'Shielding Orb / Reflection',
        descriptionPt:
          'Envolve o Envoy em um escudo orbitante de armadura Ode; reflete 50% do dano mitigado em Stagger quando combinado com Astra Sphere.',
        descriptionEn:
          'Surrounds the Envoy in protective Ode armour; reflects 50% of mitigated damage when paired with Astra Sphere.',
        computeStats: ({ virtues, lang = 'en' }) => {
          return {
            damageLabelPt: 'Reflexão (c/ Astra)',
            damageLabelEn: 'Reflect (w/ Astra)',
            damageValue: lang === 'pt' ? '50% Mitigado' : '50% Mitigated',
            buffLabelPt: 'Defesa',
            buffLabelEn: 'Defense',
            buffValue: lang === 'pt' ? 'Orbe Protetora' : 'Protective Orb',
            durationValue: '20.0s',
            cooldownBase: 45,
            cooldownEffective: computeCooldown(45, virtues.spirit),
            formulaText: '20s orb · 45s base CD'
          };
        }
      }
    ],
    passives: [
      {
        name: 'Lightning Strike',
        effectPt: 'Adiciona dano Voltaico meteórico aos golpes no solo.',
        effectEn: 'Adds supplemental Voltaic damage to groundstrikes.'
      },
      {
        name: 'Gravitate',
        effectPt: 'Chute puxa o Envoy até alvos distantes com gancho Synsylk e carrega dano Voltaico.',
        effectEn: 'Kick grapples toward ranged foes with Synsylk, charging Voltaic damage.'
      }
    ],
    notesPt:
      'Pacto tecnológico Voltaico com gancho de aproximação (Gravitate) e forte controle de Stagger.',
    notesEn:
      'Voltaic Ode tech Pact featuring Synsylk grapple mobility (Gravitate) and heavy Stagger control.'
  },
  {
    id: 'garren-rood',
    name: 'Garren Rood',
    titlePt: 'Pacto do Cervo Atormentado',
    titleEn: 'Tormented Stag Pact',
    primaryVirtue: 'spirit',
    patch: 'Early Preludes',
    arcanics: [
      {
        name: 'Torment',
        virtue: 'courage',
        typePt: 'Dreno de Vida %',
        typeEn: 'Life Drain %',
        descriptionPt:
          'Drena porcentagem da Vida restante do alvo para curar o Envoy e aliados próximos.',
        descriptionEn:
          'Drains a percentage of target remaining Life to heal the Envoy and nearby allies.',
        computeStats: ({ virtues, lang = 'en' }) => {
          const pct = (
            45 *
            (1 + 0.02 * virtues.courage + 0.004 * (virtues.spirit + virtues.grace))
          ).toFixed(1);
          return {
            damageLabelPt: 'Dreno de Vida',
            damageLabelEn: 'Remaining Life Drain',
            damageValue:
              lang === 'pt' ? `${pct}% HP atual` : `${pct}% current HP`,
            buffLabelPt: 'Cura',
            buffLabelEn: 'Healing',
            buffValue: lang === 'pt' ? 'Restaura HP aliado' : 'Heals Envoy & allies',
            durationValue: lang === 'pt' ? 'Instantânea' : 'Instant',
            cooldownBase: 20,
            cooldownEffective: computeCooldown(20, virtues.spirit),
            formulaText: '45% × (1 + 0.02 × Courage)'
          };
        }
      },
      {
        name: 'Behest',
        virtue: 'spirit',
        typePt: 'Incapacitação AoE',
        typeEn: 'AoE Debuff / Stun',
        descriptionPt:
          'Incapacita inimigos próximos tornando-os vulneráveis e ativando o Multiplicador de Letalidade.',
        descriptionEn:
          'Incapacitates nearby enemies, exposing them to Lethality Multiplier hits.',
        computeStats: ({ virtues, lang = 'en' }) => {
          const dur = (
            5 *
            (1 + 0.02 * virtues.spirit + 0.004 * (virtues.courage + virtues.grace))
          ).toFixed(1);
          return {
            damageLabelPt: 'Amplificação',
            damageLabelEn: 'Exposure',
            damageValue: 'Lethality Hit',
            buffLabelPt: 'Efeito',
            buffLabelEn: 'Debuff',
            buffValue: lang === 'pt' ? 'Atordoa & Cega' : 'Stuns & Blinds',
            durationValue: `${dur}s`,
            cooldownBase: 25,
            cooldownEffective: computeCooldown(25, virtues.spirit),
            formulaText: 'Dur 5 × (1 + 0.02 × Spirit)'
          };
        }
      },
      {
        name: 'Stampede',
        virtue: 'grace',
        typePt: 'Manada Espectral AoE',
        typeEn: 'Spectral Stag Stampede',
        descriptionPt:
          'Invoca uma manada de cervos espectrais derrubando inimigos em linha (25% em chefes).',
        descriptionEn:
          'Summons spectral stags charging forward (25% damage vs bosses).',
        computeStats: ({ virtues, lang = 'en' }) => {
          const dmg = Math.round(70 * (1 + 0.02 * virtues.grace));
          const stags = Math.round(11 * (1 + 0.02 * virtues.grace));
          const dur = (5 * (1 + 0.02 * virtues.grace)).toFixed(1);
          return {
            damageLabelPt: 'Dano Inicial / Cervo',
            damageLabelEn: 'Initial Hit / Stag',
            damageValue: `${dmg} dmg`,
            buffLabelPt: 'Quantidade',
            buffLabelEn: 'Stag Count',
            buffValue: lang === 'pt' ? `${stags} cervos` : `${stags} stags`,
            durationValue: `${dur}s`,
            cooldownBase: 26,
            cooldownEffective: computeCooldown(26, virtues.spirit),
            formulaText:
              lang === 'pt'
                ? '70 × (1 + 0.02 × G) · 11 × (1 + 0.02 × G) cervos'
                : '70 × (1 + 0.02 × G) · 11 × (1 + 0.02 × G) stags'
          };
        }
      }
    ],
    passives: [
      {
        name: 'Rood Resolve',
        effectPt: 'Concede investida com cabeçada de ~14m e maior resistência.',
        effectEn: 'Grants ~14m headbutt dash modifier and added durability.'
      },
      {
        name: 'Heartwood',
        effectPt: 'Melhora retorno de cura em drenos e confrontos prolongados.',
        effectEn: 'Boosts healing recovery in sustained fights.'
      }
    ],
    notesPt:
      'Equilibra dreno de sobrevivência e controle espiritual, versátil para híbridos Courage/Spirit.',
    notesEn:
      'Balances drain-tank sustain and spiritual control, versatile for Courage/Spirit hybrids.'
  },
  {
    id: 'moras-hand',
    name: "Mora's Hand",
    titlePt: 'Pacto do Sol Vermelho',
    titleEn: 'Red Sun Flame Pact',
    primaryVirtue: 'courage',
    patch: 'Early Preludes',
    arcanics: [
      {
        name: 'Ignus Wroth',
        virtue: 'courage',
        typePt: 'Dano de Fogo / Arma',
        typeEn: 'Flame Strike',
        descriptionPt:
          'Canaliza chamas do Sol Vermelho aplicando dano de Fogo contínuo e derretendo armadura inimiga.',
        descriptionEn:
          'Channels Red Sun flames dealing Flame damage and stripping enemy armour.',
        computeStats: ({ virtues, lang = 'en' }) => {
          const dmg = Math.round(85 + 1.8 * virtues.courage);
          const burn = Math.round(18 + 0.45 * virtues.courage);
          return {
            damageLabelPt: 'Dano Ígneo + Queima',
            damageLabelEn: 'Flame + Burn',
            damageValue: `${dmg} + ${burn}/s`,
            buffLabelPt: 'Penetração',
            buffLabelEn: 'Shred',
            buffValue: lang === 'pt' ? 'Reduz Armadura' : 'Shreds Armour',
            durationValue: '6.0s',
            cooldownBase: 16,
            cooldownEffective: computeCooldown(16, virtues.spirit),
            formulaText:
              lang === 'pt'
                ? 'Escala primariamente com Courage'
                : 'Scales primarily with Courage'
          };
        }
      },
      {
        name: 'Ember',
        virtue: 'spirit',
        typePt: 'Onda de Brasas AoE',
        typeEn: 'AoE Ember Wave',
        descriptionPt:
          'Libera brasas ardentes em arco que detonam inimigos incendiados.',
        descriptionEn:
          'Sweeps burning embers detonating scorched enemies in front of the Envoy.',
        computeStats: ({ virtues, lang = 'en' }) => {
          const dmg = Math.round(
            95 + 1.9 * virtues.spirit + 0.6 * virtues.courage
          );
          return {
            damageLabelPt: 'Dano da Onda',
            damageLabelEn: 'Wave Damage',
            damageValue: `${dmg} dmg`,
            buffLabelPt: 'Sinergia',
            buffLabelEn: 'Synergy',
            buffValue: lang === 'pt' ? 'Detona Queimadura' : 'Detonates Burn',
            durationValue: lang === 'pt' ? 'Instantânea' : 'Instant',
            cooldownBase: 18,
            cooldownEffective: computeCooldown(18, virtues.spirit),
            formulaText: '95 + 1.9 × Spirit + 0.6 × Courage'
          };
        }
      },
      {
        name: 'Inferno',
        virtue: 'courage',
        typePt: 'Erupção Solar AoE',
        typeEn: 'Solar Eruption AoE',
        descriptionPt:
          'Erupção maciça de fogo ao redor do Envoy causando alto dano de Chama e stagger.',
        descriptionEn:
          'Massive solar eruption scorching all nearby enemies with heavy Flame damage.',
        computeStats: ({ virtues, lang = 'en' }) => {
          const dmg = Math.round(160 + 2.6 * virtues.courage);
          const dur = (5 + 0.1 * virtues.spirit).toFixed(1);
          return {
            damageLabelPt: 'Dano da Erupção',
            damageLabelEn: 'Eruption Damage',
            damageValue: `${dmg} dmg`,
            buffLabelPt: 'Zona Ígnea',
            buffLabelEn: 'Flame Zone',
            buffValue: lang === 'pt' ? 'Alto Stagger' : 'High Stagger',
            durationValue: `${dur}s`,
            cooldownBase: 28,
            cooldownEffective: computeCooldown(28, virtues.spirit),
            formulaText: '160 + 2.6 × Courage · Dur 5 + 0.1 × S'
          };
        }
      }
    ],
    passives: [
      {
        name: 'Hungry Flame',
        effectPt: 'Amplifica dano de Fogo contra alvos com armadura reduzida.',
        effectEn: 'Amplifies Flame damage against armour-shredded targets.'
      },
      {
        name: 'Smolder',
        effectPt: 'Aplica queimadura contínua ao redor em combates corpo a corpo.',
        effectEn: 'Applies lingering scorch burn aura in melee combat.'
      }
    ],
    notesPt:
      'Associado à Kith of Kings; excelente com Igne Mora e armas de Coragem.',
    notesEn:
      'Aligned with Kith of Kings; pairs naturally with Igne Mora and Courage scaling.'
  },
  {
    id: 'bromius',
    name: 'Bromius',
    titlePt: 'Pacto do Guardião Ancestral',
    titleEn: 'Ancient Guardian Pact',
    primaryVirtue: 'courage',
    patch: 'P11',
    arcanics: [
      {
        name: 'Rump Thump',
        virtue: 'courage',
        typePt: 'Impacto Sísmico (Escala Armadura)',
        typeEn: 'Armour-Scaled AoE Slam',
        descriptionPt:
          'Salta e esmaga o chão em área; o dano e stagger escalam diretamente com a Armadura Física equipada.',
        descriptionEn:
          'Leaps and slams the ground; AoE damage and Stagger scale with your equipped Physical Armour.',
        computeStats: ({ virtues, armorPhysical = 24, lang = 'en' }) => {
          const dmg = Math.round(90 + virtues.courage * 1.3 + armorPhysical * 2.5);
          return {
            damageLabelPt: 'Dano Sísmico',
            damageLabelEn: 'Seismic Damage',
            damageValue: `${dmg} dmg`,
            buffLabelPt: 'Bônus Armadura',
            buffLabelEn: 'Armour Scaling',
            buffValue: `+${Math.round(armorPhysical * 2.5)} (Arm ${armorPhysical})`,
            durationValue: lang === 'pt' ? 'Instantânea' : 'Instant',
            cooldownBase: 20,
            cooldownEffective: computeCooldown(20, virtues.spirit),
            formulaText:
              lang === 'pt'
                ? '90 + 1.3×C + 2.5×Armadura Física'
                : '90 + 1.3×C + 2.5×Physical Armour'
          };
        }
      },
      {
        name: 'Wevetroot',
        virtue: 'spirit',
        typePt: 'Raízes / Controle',
        typeEn: 'Root Snare AoE',
        descriptionPt:
          'Prende inimigos em raízes ancestrais imobilizando avanços enquanto reduz dano recebido.',
        descriptionEn:
          'Entangles enemies in ancestral roots halting advances while bolstering defense.',
        computeStats: ({ virtues, lang = 'en' }) => {
          const dur = (7 + 0.15 * virtues.spirit).toFixed(1);
          return {
            damageLabelPt: 'Controle',
            damageLabelEn: 'Root Control',
            damageValue: lang === 'pt' ? 'Imobiliza AoE' : 'AoE Root Snare',
            buffLabelPt: 'Mitigação',
            buffLabelEn: 'Mitigation',
            buffValue: lang === 'pt' ? '+15 Estabilidade' : '+15 Stability',
            durationValue: `${dur}s`,
            cooldownBase: 22,
            cooldownEffective: computeCooldown(22, virtues.spirit),
            formulaText: 'Dur 7 + 0.15 × Spirit'
          };
        }
      },
      {
        name: 'Song of Growth',
        virtue: 'courage',
        typePt: 'Fortificação / Cura',
        typeEn: 'Fortify & Regen',
        descriptionPt:
          'Aumenta fortemente a resistência do grupo e regenera Vida durante combates pesados.',
        descriptionEn:
          'Bolsters party fortitude and regenerates Life through heavy encounters.',
        computeStats: ({ virtues }) => {
          const dur = (12 + 0.25 * virtues.spirit).toFixed(1);
          const armorBonus = Math.round(12 + 0.35 * virtues.courage);
          return {
            damageLabelPt: 'Armadura Extra',
            damageLabelEn: 'Bonus Armour',
            damageValue: `+${armorBonus} Arm`,
            buffLabelPt: 'Regeneração',
            buffLabelEn: 'Regen',
            buffValue: `+${Math.round(5 + 0.2 * virtues.spirit)} HP/s`,
            durationValue: `${dur}s`,
            cooldownBase: 26,
            cooldownEffective: computeCooldown(26, virtues.spirit),
            formulaText: 'Arm 12 + 0.35×C · Dur 12 + 0.25×S'
          };
        }
      }
    ],
    passives: [
      {
        name: 'Barkskin',
        effectPt: 'Converte parte da Armadura em resistência extra contra stagger.',
        effectEn: 'Converts portion of Armour into stagger resistance.'
      },
      {
        name: 'Stalwart',
        effectPt: 'Concede chance de resistir a derrubadas e golpes pesados.',
        effectEn: 'Grants a chance to resist knockdowns and heavy guard breaks.'
      }
    ],
    notesPt:
      'Adicionado no Preludes 11 (The Waste Bear). Focado em sobrevivência máxima, Armadura e Escudos/Pesadas.',
    notesEn:
      'Added in Preludes 11 (The Waste Bear). Focused on peak survivability, Armour scaling, and Heavy/Shield builds.'
  }
];

export const RUNES: Rune[] = [
  // Heavy (P17 Crimsonfell + Core)
  {
    id: 'crimsonfell',
    name: 'Crimsonfell',
    combatArt: 'Heavy',
    totemSlot: 'courage',
    patch: 'P17',
    effectPt:
      'Salta e golpeia o solo com força mística causando dano Arcânico e explosão (anula dano de queda).',
    effectEn:
      'Leap and strike down with mystic force for heavy Arcanic damage and an explosion (negates fall damage).'
  },
  {
    id: 'cindermore',
    name: 'Cindermore',
    combatArt: 'Heavy',
    totemSlot: 'courage',
    patch: 'P14',
    effectPt: 'Imbui golpes pesados com brasas flamejantes e explosão ígnea.',
    effectEn: 'Imbues heavy swings with scorching embers and fiery burst.'
  },
  {
    id: 'treefell',
    name: 'Treefell',
    combatArt: 'Heavy',
    totemSlot: 'courage',
    patch: 'P14',
    effectPt: 'Golpe descendente devastador focado em quebra de postura e stagger.',
    effectEn: 'Crushing downward cleave focused on high stagger and posture break.'
  },
  {
    id: 'wardwark',
    name: 'Wardwark',
    combatArt: 'Heavy',
    totemSlot: 'courage',
    patch: 'P14',
    effectPt: 'Cria barreira protetora temporária ao carregar ataques pesados.',
    effectEn: 'Grants a temporary protective ward while charging heavy strikes.'
  },
  // Magick (P17 Lunarcure + Core)
  {
    id: 'lunarcure',
    name: 'Lunarcure',
    combatArt: 'Magick',
    totemSlot: 'spirit',
    patch: 'P17',
    effectPt:
      'Conjura magia encantada com dano Arcânico bônus e explosão que cura porcentagem da Vida.',
    effectEn:
      'Casts enchanted magick dealing bonus Arcanic damage and bursting to heal a % of Life.'
  },
  {
    id: 'archstorm',
    name: 'Archstorm',
    combatArt: 'Magick',
    totemSlot: 'spirit',
    patch: 'P14',
    effectPt: 'Desencadeia descarga Voltaica em cadeia nos alvos atingidos.',
    effectEn: 'Unleashes chaining Voltaic lightning arcs across targets.'
  },
  // Bow
  {
    id: 'alcas-breath',
    name: "Alca's Breath",
    combatArt: 'Bow',
    totemSlot: 'grace',
    patch: 'P14',
    effectPt: 'Disparo perfurante de longo alcance com bônus de precisão.',
    effectEn: 'Long-range piercing shot with heightened precision scaling.'
  },
  {
    id: 'carrionite',
    name: 'Carrionite',
    combatArt: 'Bow',
    totemSlot: 'spirit',
    patch: 'P14',
    effectPt: 'Flechas espectrais que aplicam dano contínuo e enfraquecimento.',
    effectEn: 'Spectral arrows applying lingering corruption and debuffs.'
  },
  {
    id: 'dissever',
    name: 'Dissever',
    combatArt: 'Bow',
    totemSlot: 'spirit',
    patch: 'P14',
    effectPt: 'Dispara flecha fortalecida causando alto dano Arcânico, stagger e explosão.',
    effectEn:
      'Fires an empowered arrow dealing high Arcanic damage, stagger, and detonation.'
  },
  {
    id: 'the-torrent',
    name: 'The Torrent',
    combatArt: 'Bow',
    totemSlot: 'courage',
    patch: 'P14',
    effectPt: 'Rajada carregada com alto impacto físico e empurrão.',
    effectEn: 'Charged volley delivering heavy physical impact and knockback.'
  },
  // Long Blade
  {
    id: 'everflame',
    name: 'Everflame',
    combatArt: 'Long Blade',
    totemSlot: 'courage',
    patch: 'P14',
    effectPt: 'Lâmina flamejante que incendeia inimigos com ataques consecutivos.',
    effectEn: 'Fiery blade enchantment igniting enemies across combos.'
  },
  {
    id: 'fortflank',
    name: 'Fortflank',
    combatArt: 'Long Blade',
    totemSlot: 'grace',
    patch: 'P14',
    effectPt: 'Aumenta dano em contra-ataques, flancos e aparadas.',
    effectEn: 'Amplifies damage on parries, ripostes, and flanking strikes.'
  },
  {
    id: 'smeltsquall',
    name: 'Smeltsquall',
    combatArt: 'Long Blade',
    totemSlot: 'grace',
    patch: 'P14',
    effectPt: 'Corte veloz que projeta onda elemental à frente.',
    effectEn: 'Swift slash projecting an elemental wave forward.'
  },
  {
    id: 'the-mistgale',
    name: 'The Mistgale',
    combatArt: 'Long Blade',
    totemSlot: 'grace',
    patch: 'P14',
    effectPt: 'Golpe fluido com avanço e evasão em névoa.',
    effectEn: 'Fluid lunge strike weaving mist evasion into blade combos.'
  },
  // Short Blade
  {
    id: 'parapelt',
    name: 'Parapelt',
    combatArt: 'Short Blade',
    totemSlot: 'courage',
    patch: 'P14',
    effectPt: 'Encanta a lâmina para causar dano Arcânico bônus e curar o Envoy.',
    effectEn: 'Enchants the blade to deal bonus Arcanic damage and heal the Envoy.'
  },
  {
    id: 'emberaught',
    name: 'Emberaught',
    combatArt: 'Short Blade',
    totemSlot: 'courage',
    patch: 'P14',
    effectPt: 'Golpes rápidos inflamam o alvo com faíscas acumulativas.',
    effectEn: 'Rapid strikes ignite targets with stacking ember sparks.'
  },
  {
    id: 'flamepitch',
    name: 'Flamepitch',
    combatArt: 'Short Blade',
    totemSlot: 'grace',
    patch: 'P14',
    effectPt: 'Arremesso ou investida explosiva com dano de fogo.',
    effectEn: 'Explosive throw or dash attack bursting with flame.'
  },
  {
    id: 'the-flitsmoke',
    name: 'The Flitsmoke',
    combatArt: 'Short Blade',
    totemSlot: 'grace',
    patch: 'P14',
    effectPt: 'Nuvem de fumaça após golpe crítico permitindo reposicionamento.',
    effectEn: 'Releases a smoke veil after strikes for rapid repositioning.'
  },
  // Polearm
  {
    id: 'astralflare',
    name: 'Astralflare',
    combatArt: 'Polearm',
    totemSlot: 'spirit',
    patch: 'P14',
    effectPt: 'Explosão estelar na ponta da lança causando dano Arcânico.',
    effectEn: 'Starlight flare bursting from spear thrusts for Arcanic damage.'
  },
  {
    id: 'cragprick',
    name: 'Cragprick',
    combatArt: 'Polearm',
    totemSlot: 'courage',
    patch: 'P14',
    effectPt:
      'Escudo de imunidade a stagger que explode quando a Vida cai abaixo de um limite.',
    effectEn:
      'Grants a stagger-immunity shield that explodes when Life drops below a threshold.'
  },
  {
    id: 'splitbolt',
    name: 'Splitbolt',
    combatArt: 'Polearm',
    totemSlot: 'grace',
    patch: 'P14',
    effectPt: 'Invoca chuva de lanças espectrais em área.',
    effectEn: 'Calls down an AoE barrage of spectral spears.'
  },
  {
    id: 'torcheternal',
    name: 'Torcheternal',
    combatArt: 'Polearm',
    totemSlot: 'courage',
    patch: 'P14',
    effectPt: 'Concede bônus contínuo de dano de Chama aos ataques.',
    effectEn: 'Grants sustained Flame damage bonus to polearm attacks.'
  },
  // Shield
  {
    id: 'forburn',
    name: 'Forburn',
    combatArt: 'Shield',
    totemSlot: 'courage',
    patch: 'P14',
    effectPt: 'Golpe pesado de escudo imbuído com dano de fogo que incendeia inimigos.',
    effectEn: 'Heavy shield slam imbued with flame damage that ignites foes.'
  },
  {
    id: 'scarletsling',
    name: 'Scarletsling',
    combatArt: 'Shield',
    totemSlot: 'grace',
    patch: 'P14',
    effectPt: 'Arremesso de escudo com ricochete e sangramento.',
    effectEn: 'Ricocheting shield throw inflicting bleed on impact.'
  },
  {
    id: 'soothesayer',
    name: 'Soothesayer',
    combatArt: 'Shield',
    totemSlot: 'courage',
    patch: 'P14',
    effectPt: 'Escudo anti-stagger reativo que detona ao absorver dano.',
    effectEn: 'Stagger-immunity barrier that detonates after taking threshold damage.'
  },
  {
    id: 'the-durglint',
    name: 'The Durglint',
    combatArt: 'Shield',
    totemSlot: 'spirit',
    patch: 'P14',
    effectPt: 'Emite feixe de luz ao bloquear e fortalece os próximos golpes corpo a corpo.',
    effectEn: 'Projects a beam of light while blocking and empowers subsequent melee strikes.'
  },
  // Flyblade
  {
    id: 'hurlwind',
    name: 'Hurlwind',
    combatArt: 'Flyblade',
    totemSlot: 'spirit',
    patch: 'P14',
    effectPt: 'Adiciona bônus de dano Arcânico aos arremessos giratórios.',
    effectEn: 'Adds Arcanic damage bonus to spinning flyblade throws.'
  },
  {
    id: 'mortrite',
    name: 'Mortrite',
    combatArt: 'Flyblade',
    totemSlot: 'spirit',
    patch: 'P14',
    effectPt: 'Marca alvos aumentando o dano sofrido durante o efeito.',
    effectEn: 'Applies a lingering mark increasing damage taken by enemies.'
  },
  {
    id: 'picktrix',
    name: 'Picktrix',
    combatArt: 'Flyblade',
    totemSlot: 'spirit',
    patch: 'P14',
    effectPt: 'Aumenta dano direto de projéteis arremessados.',
    effectEn: 'Boosts direct projectile throw damage.'
  },
  {
    id: 'reaproot',
    name: 'Reaproot',
    combatArt: 'Flyblade',
    totemSlot: 'spirit',
    patch: 'P14',
    effectPt: 'Concede bônus de dano Arcânico, Stagger e Explosão ao retornar.',
    effectEn: 'Grants Arcanic, Stagger, and Explosion damage bonuses.'
  }
];
