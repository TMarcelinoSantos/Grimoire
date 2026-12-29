export interface Die {
  sides: number
  value: number
  /** The lower or higher d20 ignored by advantage or disadvantage. */
  dropped?: boolean
}

/** A d20 that counted shows a 20. */
export const isNatural20 = (dice: Die[]) =>
  dice.some((d) => d.sides === 20 && d.value === 20 && !d.dropped)

export const rollDie = (sides: number, random = Math.random): Die => ({
  sides,
  value: Math.floor(random() * sides) + 1,
})

const TERM = '(?:\\d*d\\d+|\\d+)'
const EXPRESSION = new RegExp(`^\\s*[+-]?\\s*${TERM}(?:\\s*[+-]\\s*${TERM})*`, 'i')

/** Rolls the dice a text starts with, such as "2d6 + 3 slashing". Undefined when it starts with none. */
export function rollText(text: string, random = Math.random) {
  const expression = text.match(EXPRESSION)?.[0].trim()
  if (!expression || !/d/i.test(expression)) return undefined
  const dice: Die[] = []
  let mod = 0
  let total = 0
  for (const [, sign, count, sides, flat] of expression.matchAll(/([+-]?)\s*(?:(\d*)d(\d+)|(\d+))/gi)) {
    const factor = sign === '-' ? -1 : 1
    if (flat) mod += factor * Number(flat)
    else {
      if (Number(sides) < 1) return undefined
      const rolled = Array.from({ length: Math.min(100, Number(count || 1)) }, () => rollDie(Number(sides), random))
      dice.push(...rolled)
      total += factor * rolled.reduce((sum, d) => sum + d.value, 0)
    }
  }
  return { expression, dice, mod, total: total + mod }
}
