/** A spell from the free SRD 5.1 rules (CC BY 4.0, credited in the README). */
export interface SrdSpell {
  school: string
  time: string
  range: string
  components: string
  material?: string
  duration: string
  concentration?: boolean
  ritual?: boolean
  attack?: boolean
  save?: string
  damageType?: string
  /** Dice by slot level, or by character level for cantrips. */
  damage?: Record<string, string>
  heal?: Record<string, string>
  desc: string
  higher?: string
}

/** Loaded only when a spell is first shown. Sheets add notes such as "Sleep (Domain)", which are ignored. */
export async function findSpell(name: string): Promise<SrdSpell | undefined> {
  const { default: spells } = await import('@/data/srd-spells.json')
  return (spells as unknown as Record<string, SrdSpell>)[
    name
      .replace(/\s*\(.*\)$/, '')
      .trim()
      .toLowerCase()
  ]
}
