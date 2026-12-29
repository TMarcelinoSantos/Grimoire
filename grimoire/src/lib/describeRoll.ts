import type { Roll } from '@/stores/rolls'

/** How a total was reached, as in "14 + 5" or "18 (4) + 5, advantage". */
export function describeRoll({ dice, mod, mode }: Roll) {
  const kept = dice.filter((d) => !d.dropped).map((d) => d.value)
  const dropped = dice.filter((d) => d.dropped).map((d) => d.value)
  return (
    kept.join(' + ') +
    (dropped.length ? ` (${dropped.join(', ')})` : '') +
    (mod ? ` ${mod < 0 ? '−' : '+'} ${Math.abs(mod)}` : '') +
    (mode ? `, ${mode.toLowerCase()}` : '')
  )
}
