import {
  ABILITY_KEYS, CLASS_ACCENT, COIN_KEYS, SKILLS, STORY_FIELDS, blankDetails, classDetails,
  type Abilities, type Character, type CharacterClass, type Item, type Spell, type StoryKey,
} from '@/data/characters'
import { parseFeatures } from '@/lib/parseFeatures'

/** Turns this template's raw fields into a Character. Throws a readable message instead of guessing. */
export function parseSheet(f: Record<string, string>): Character {
  if (!('character-name' in f)) throw new Error('This sheet layout is not supported yet.')

  // Unsigned on purpose: a "+3" here means a modifier ended up where a score belongs.
  const num = (field: string, fallback?: string) => {
    const digits = (f[field] ?? fallback)?.match(/^\d+/)?.[0]
    if (!digits) throw new Error(`Could not read "${field}" from this sheet.`)
    return Number(digits)
  }

  // "Cleric [Twilight Domain] (3)" -> Cleric, 3. shortcut: single class only, extend for multiclass sheets.
  const [, cls, subclass, level] = f['class-level']?.match(/^(\w+)\s*(?:\[(.*?)\])?\s*\((\d+)\)$/) ?? []
  if (!cls || !(cls in CLASS_ACCENT)) throw new Error(`Unsupported class: "${f['class-level'] ?? 'empty'}".`)

  const name = f['character-name']!
  const max = num('hp-max')
  return {
    id: name.toLowerCase(), // importing the same name again updates that character
    name,
    race: f['race'] ?? 'Unknown',
    cls: cls as CharacterClass,
    level: Number(level),
    hp: { cur: num('hp-current', String(max)), max, temp: num('hp-temp', '0') },
    ac: num('ac'),
    speed: num('speed'),
    // This template keeps the score in "str-mod" and the modifier in "str".
    abilities: Object.fromEntries(ABILITY_KEYS.map((k) => [k, num(`${k}-mod`)])) as Abilities,
    ...classDetails(cls as CharacterClass),
    ...blankDetails(),
    subclass: subclass ?? '',
    background: f['background'] ?? '',
    alignment: f['alignment'] ?? '',
    saves: ABILITY_KEYS.filter((k) => f[`${k}-save-check`]),
    skills: Object.keys(SKILLS).filter((s) => f[`${s.toLowerCase().replace(/ /g, '-')}-check`]),
    attacks: [1, 2, 3]
      .filter((n) => f[`weapon-name-${n}`])
      .map((n) => ({
        name: f[`weapon-name-${n}`]!,
        bonus: f[`weapon-attack-bonus-${n}`] ?? '',
        damage: f[`weapon-damage-${n}`] ?? '',
      })),
    spells: parseSpells(f),
    // Every spell page repeats the slot totals, so the highest one is the real total.
    slots: Array.from({ length: 9 }, (_, i) => ({
      max: Math.max(...[1, 2, 3, 4, 5, 6].map((page) => parseInt(f[`spell-slots-${i + 1}-${page}`] ?? '') || 0)),
      used: 0,
    })),
    // This template lists the gear in "features-and-traits"; the real features are in "features-and-traits-2".
    inventory: [f['equipment'], f['features-and-traits']].flatMap(parseItems),
    coins: Object.fromEntries(COIN_KEYS.map((k) => [k, parseInt(f[k] ?? '') || 0])) as Character['coins'],
    proficiencies: f['other-profs'] ?? '',
    features: f['features-and-traits-2'] ?? '',
    featureList: parseFeatures(f['features-and-traits-2']),
    story: Object.fromEntries(Object.keys(STORY_FIELDS).map((k) => [k, f[k] ?? ''])) as Record<StoryKey, string>,
  }
}

/** Spell fields are named "spells-<level>-<row>-<page>". */
function parseSpells(f: Record<string, string>): Spell[] {
  const levels = new Map<string, number>()
  for (const [field, name] of Object.entries(f)) {
    const level = field.match(/^spells-(\d)-\d+-\d+$/)?.[1]
    if (level) levels.set(name, Number(level))
  }
  return [...levels].map(([name, level]) => ({ name, level }))
}

/** One item per line, with an optional quantity: "Torch x10". */
function parseItems(text = ''): Item[] {
  return text
    .split(/[\r\n]+/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const [, name, qty] = line.match(/^(.+?)\s+x(\d+)$/) ?? []
      return { name: name ?? line, qty: Number(qty ?? 1), notes: '' }
    })
}
