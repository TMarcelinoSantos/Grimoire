import { expect, it } from 'vitest'
import { addTemp, damage, diceAt, heal, passiveWisdom, profBonus } from '@/lib/rules'

it('applies damage, healing and temporary hit points', () => {
  expect(damage({ cur: 24, max: 29, temp: 5 }, 7)).toEqual({ cur: 22, max: 29, temp: 0 })
  expect(damage({ cur: 3, max: 29, temp: 0 }, 50).cur).toBe(0)
  expect(heal({ cur: 24, max: 29 }, 50).cur).toBe(29)
  expect(addTemp({ cur: 24, max: 29, temp: 5 }, 3).temp).toBe(5)
})

it('clears death saves on healing, not on damage', () => {
  const hp = { cur: 0, max: 29, deathSaves: { successes: 1, failures: 2 } }
  expect(damage(hp, 3).deathSaves).toEqual({ successes: 1, failures: 2 })
  expect(heal(hp, 1).deathSaves).toBeUndefined()
})

it('derives passive wisdom from Perception', () => {
  const c = { level: 4, skills: ['Perception'], abilities: { str: 8, dex: 18, con: 16, int: 8, wis: 16, cha: 8 } }
  expect(passiveWisdom(c)).toBe(15)
  expect(passiveWisdom({ ...c, skills: [] })).toBe(13)
})

it('picks spell dice for the level and adds the modifier', () => {
  const cantrip = { 1: '1d8', 5: '2d8', 11: '3d8' }
  expect([4, 5, 12].map((level) => diceAt(cantrip, level))).toEqual(['1d8', '2d8', '3d8'])
  expect(diceAt({ 1: '1d8 + MOD' }, 1, 3)).toBe('1d8 + 3')
  expect(diceAt({ 1: '1d8 + MOD' }, 1, -1)).toBe('1d8 - 1')
  expect(diceAt({ 2: '2d8' }, 1)).toBeUndefined()
})

it('derives the proficiency bonus from the level', () => {
  expect([1, 4, 5, 17].map(profBonus)).toEqual([2, 2, 3, 6])
})
