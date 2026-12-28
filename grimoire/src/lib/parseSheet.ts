import {
  ABILITY_KEYS, CLASS_ACCENT, classDetails,
  type Abilities, type Character, type CharacterClass,
} from '@/data/characters'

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
  const [, cls, level] = f['class-level']?.match(/^(\w+)\s*(?:\[.*?\])?\s*\((\d+)\)$/) ?? []
  if (!cls || !(cls in CLASS_ACCENT)) throw new Error(`Unsupported class: "${f['class-level'] ?? 'empty'}".`)

  const name = f['character-name']!
  const max = num('hp-max')
  return {
    id: name.toLowerCase(), // importing the same name again updates that character
    name,
    race: f['race'] ?? 'Unknown',
    cls: cls as CharacterClass,
    level: Number(level),
    hp: { cur: num('hp-current', String(max)), max },
    ac: num('ac'),
    speed: num('speed'),
    // This template keeps the score in "str-mod" and the modifier in "str".
    abilities: Object.fromEntries(ABILITY_KEYS.map((k) => [k, num(`${k}-mod`)])) as Abilities,
    ...classDetails(cls as CharacterClass),
  }
}