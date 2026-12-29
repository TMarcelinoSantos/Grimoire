import { toRaw } from 'vue'
import type { Character } from '@/data/characters'

/** Updates a saved character from a newly imported sheet, keeping what only exists in the app. */
export function mergeImport(current: Character, sheet: Character): Character {
  const saved = toRaw(current) // reactive objects cannot be cloned or stored
  const { journal, quests, people, companions, conditions, exhaustion, concentration, picture } = saved
  const notes = new Map(saved.spells.map((s) => [s.name, s.notes]))
  const counters = new Map(saved.featureList.map((f) => [f.name, f]))
  return structuredClone({
    ...sheet,
    ...{ journal, quests, people, companions, conditions, exhaustion, concentration, picture },
    // A sheet with no weapons must not erase the attacks typed in the app.
    attacks: sheet.attacks.length ? sheet.attacks : saved.attacks,
    spells: sheet.spells.map((s) => ({ ...s, notes: notes.get(s.name) })),
    featureList: sheet.featureList.map((f) => {
      const old = counters.get(f.name)
      return old ? { ...f, max: old.max, used: old.used, reset: old.reset } : f
    }),
  })
}
