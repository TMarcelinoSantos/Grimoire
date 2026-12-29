import type { Character } from '@/data/characters'

export const mod = (score: number) => Math.floor((score - 10) / 2)
export const fmt = (n: number) => (n >= 0 ? `+${n}` : `${n}`)
export const profBonus = (level: number) => Math.ceil(level / 4) + 1

// shortcut: ignores bonuses such as the Observant feat; import the sheet's "passive" field if one is needed.
export const passiveWisdom = (c: Pick<Character, 'abilities' | 'skills' | 'level'>) =>
  10 + mod(c.abilities.wis) + (c.skills.includes('Perception') ? profBonus(c.level) : 0)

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
