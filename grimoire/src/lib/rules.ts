import { SPELL_ABILITY, type Character } from '@/data/characters'

export const mod = (score: number) => Math.floor((score - 10) / 2)
export const fmt = (n: number) => (n >= 0 ? `+${n}` : `${n}`)
export const profBonus = (level: number) => Math.ceil(level / 4) + 1

// shortcut: ignores bonuses such as the Observant feat; import the sheet's "passive" field if one is needed.
export const passiveWisdom = (c: Pick<Character, 'abilities' | 'skills' | 'level'>) =>
  10 + mod(c.abilities.wis) + (c.skills.includes('Perception') ? profBonus(c.level) : 0)

type Caster = Pick<Character, 'cls' | 'abilities' | 'level'>

/** The modifier of the class's spellcasting ability; undefined for classes without spells. */
export function spellMod(c: Caster) {
  const ability = SPELL_ABILITY[c.cls]
  return ability && mod(c.abilities[ability])
}

export function spellAttack(c: Caster) {
  const m = spellMod(c)
  return m === undefined ? undefined : m + profBonus(c.level)
}

/** Picks the dice for a level from a table such as { 1: '1d8', 5: '2d8' } and fills in the modifier. */
export function diceAt(table: Record<string, string>, level: number, modifier = 0) {
  const key = Object.keys(table).map(Number).filter((k) => k <= level).sort((a, b) => b - a)[0]
  return key === undefined ? undefined : table[key]!.replace('+ MOD', modifier < 0 ? `- ${-modifier}` : `+ ${modifier}`)
}

/** Restores everything a long rest does. Changes the character in place, for use in `store.update`. */
export function longRest(c: Character) {
  c.hp = { ...c.hp, cur: c.hp.max, temp: 0, deathSaves: undefined }
  for (const slot of c.slots) slot.used = 0
  for (const feature of c.featureList) feature.used = 0
  c.exhaustion = Math.max(0, c.exhaustion - 1)
  c.concentration = ''
}

/** Short-rest features come back, and so do a Warlock's slots. */
export function shortRest(c: Character) {
  for (const feature of c.featureList) if (feature.reset === 'short') feature.used = 0
  if (c.cls === 'Warlock') for (const slot of c.slots) slot.used = 0
}

type Hp = Character['hp']

/** Damage uses up temporary hit points first. */
export function damage(hp: Hp, amount: number): Hp {
  const temp = hp.temp ?? 0
  return {
    ...hp,
    temp: Math.max(0, temp - amount),
    cur: Math.max(0, hp.cur - Math.max(0, amount - temp)),
  }
}

/** Regaining hit points also clears the death saves. */
export const heal = (hp: Hp, amount: number): Hp => ({
  ...hp,
  cur: Math.min(hp.max, hp.cur + amount),
  deathSaves: undefined,
})

/** Temporary hit points do not stack: the higher value wins. */
export const addTemp = (hp: Hp, amount: number): Hp => ({ ...hp, temp: Math.max(hp.temp ?? 0, amount) })
