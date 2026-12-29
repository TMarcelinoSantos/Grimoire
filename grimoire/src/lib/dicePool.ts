import { computed, ref } from 'vue'

export const SIDES = [4, 6, 8, 10, 12, 20, 100]

/** The dice picked for the next roll, with a modifier. */
export function useDicePool() {
  const counts = ref<Record<number, number>>({})
  const mod = ref<number | ''>(0)
  const add = (sides: number, by: number) =>
    (counts.value[sides] = Math.min(20, Math.max(0, (counts.value[sides] ?? 0) + by)))
  function clear() {
    counts.value = {}
    mod.value = 0
  }

  /** How many sides each die has, one entry per die. */
  const picked = computed(() => SIDES.flatMap((s) => Array<number>(counts.value[s] ?? 0).fill(s)))
  const flat = computed(() => Math.trunc(Number(mod.value) || 0))
  const expression = computed(() => {
    const dice = SIDES.filter((s) => counts.value[s]).map((s) => `${counts.value[s]}d${s}`)
    return dice.length
      ? dice.join(' + ') +
          (flat.value ? ` ${flat.value < 0 ? '-' : '+'} ${Math.abs(flat.value)}` : '')
      : ''
  })
  return { counts, mod, flat, picked, expression, add, clear }
}
