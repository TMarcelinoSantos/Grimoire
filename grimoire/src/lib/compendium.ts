/** An article written by scripts/build-compendium.mjs from the free SRD 5.1 rules. */
interface Article {
  id: string
  name: string
  /** What it is, such as "3rd-level evocation". */
  sub: string
  /** Label and value. Values and `html` are markup made by the script, never by the user. */
  facts: [label: string, value: string][]
  html: string
}

export const KINDS = {
  spells: 'Spells',
  monsters: 'Monsters',
  equipment: 'Equipment',
  'magic-items': 'Magic items',
  classes: 'Classes',
  races: 'Races',
  rules: 'Rules',
  conditions: 'Conditions',
}
export type Kind = keyof typeof KINDS

export interface Entry extends Article {
  kind: Kind
  /** Everything the article says, in lower case, without tags or the labels every article has. */
  text: string
}

/** Rules that belong with another subject share its miniature. */
const RULE_ART: Record<string, string> = {
  Combat: 'combat',
  Spellcasting: 'spells',
  Equipment: 'equipment',
  'Weapon property': 'equipment',
}
/** Each school of magic has its own scene; divination keeps the stargazers of the spells. */
const SCHOOL_ART: Record<string, string> = {
  abjuration: 'celestial',
  conjuration: 'fiend',
  enchantment: 'bard',
  evocation: 'elemental',
  illusion: 'aberration',
  necromancy: 'undead',
  transmutation: 'races',
}
const MONSTER_ART =
  /\b(aberration|beast|celestial|dragon|elemental|fey|fiend|giant|humanoid|monstrosity|plant|undead)s?\b/
const CLASSES =
  /barbarian|bard|cleric|druid|fighter|monk|paladin|ranger|rogue|sorcerer|warlock|wizard/i

/** The name of the miniature that illustrates an article. */
export function artFor({
  kind,
  id,
  name,
  sub,
}: Pick<Entry, 'kind' | 'id' | 'name' | 'sub'>): string {
  if (kind === 'spells' || sub === 'School of magic') {
    const words = (kind === 'spells' ? sub : name).toLowerCase().split(' ')
    return words.map((w) => SCHOOL_ART[w]).find(Boolean) ?? 'spells'
  }
  if (kind === 'monsters') return sub.match(MONSTER_ART)?.[1] ?? 'monsters'
  if (kind === 'classes') {
    const cls = (sub === 'Class' ? id : sub).match(CLASSES)![0].toLowerCase()
    return cls === 'warlock' ? 'fiend' : cls
  }
  if (kind === 'rules') return RULE_ART[sub === 'Chapter' ? name : sub] ?? 'rules'
  return kind
}

const files = import.meta.glob<Article[]>('@/data/compendium/*.json', { import: 'default' })

/** Loaded only when the compendium is first opened. */
export async function loadCompendium(): Promise<Entry[]> {
  const lists = await Promise.all(
    (Object.keys(KINDS) as Kind[]).map(async (kind) =>
      (await files[`/src/data/compendium/${kind}.json`]!()).map((article) => ({
        ...article,
        kind,
        text: [article.name, article.sub, ...article.facts.map(([, value]) => value), article.html]
          .join(' ')
          .replace(/<[^>]+>/g, ' ')
          .toLowerCase(),
      })),
    ),
  )
  return lists.flat()
}

/** Every word must appear. Articles with all of them in the name come apart from those that only mention them. */
export function searchEntries(entries: Entry[], query: string) {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean)
  const has = (text: string) => words.every((w) => text.includes(w))
  const named = entries.filter((e) => has(e.name.toLowerCase()))
  if (!words.length) return { named, mentioned: [] }
  const starts = (e: Entry) => (e.name.toLowerCase().startsWith(words[0]!) ? 0 : 1)
  const titles = new Set(named)
  return {
    named: named.sort((a, b) => starts(a) - starts(b)),
    mentioned: entries.filter((e) => !titles.has(e) && has(e.text)),
  }
}
