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
