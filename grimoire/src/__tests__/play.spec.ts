import { reactive } from 'vue'
import { expect, it } from 'vitest'
import { blankDetails, classDetails, type Character } from '@/data/characters'
import { isNatural20, rollText } from '@/lib/dice'
import { mergeImport } from '@/lib/mergeImport'
import { newFeature, parseFeatures } from '@/lib/parseFeatures'
import { longRest, shortRest } from '@/lib/rules'

const character = (extra: Partial<Character> = {}): Character => ({
  id: 'grog', name: 'Grog', race: 'Grung', cls: 'Cleric', level: 4, hp: { cur: 3, max: 40 }, ac: 17, speed: 25,
  abilities: { str: 8, dex: 18, con: 16, int: 8, wis: 16, cha: 8 },
  ...classDetails('Cleric'), ...blankDetails(), ...extra,
})

it('splits features into entries and keeps their paragraphs together', () => {
  const list = parseFeatures(
    'Damage Immunities: poison\n\n-----Actions-----\nChannel Divinity: Turn Undead. Undead within 30 feet flee.\n\n' +
      'Eyes of Night. You can see in the dark.\n\nAs an action, you can share it.\n\n   * One creature.',
  )
  expect(list.map((f) => f.name)).toEqual(['Damage Immunities', 'Channel Divinity: Turn Undead', 'Eyes of Night'])
  expect(list[2]!.text).toBe('You can see in the dark.\n\nAs an action, you can share it.\n\n* One creature.')
  expect(parseFeatures('')).toEqual([])
})

it('rolls the dice a text starts with', () => {
  const max = () => 0.999
  expect(rollText('2d6 + 3 slashing', max)).toMatchObject({ total: 15, mod: 3 })
  expect(rollText('1d6-1 bludgeoning', max)?.total).toBe(5)
  expect(rollText('+2d6', max)?.total).toBe(12)
  expect(rollText('1d8+3, hits 2 targets', () => 0)?.total).toBe(4)
  expect(rollText('1 piercing')).toBeUndefined()
  expect(rollText('see notes')).toBeUndefined()
})

it('restores the right things on each rest', () => {
  const features = [{ ...newFeature('Channel'), max: 1, used: 1, reset: 'short' as const }, { ...newFeature('Eyes'), max: 1, used: 1 }]
  const c = character({ featureList: features, exhaustion: 2, concentration: 'Bless', slots: [{ max: 4, used: 3 }] })
  shortRest(c)
  expect([c.featureList.map((f) => f.used), c.slots[0]!.used]).toEqual([[0, 1], 3])
  longRest(c)
  expect([c.hp.cur, c.featureList[1]!.used, c.slots[0]!.used, c.exhaustion, c.concentration]).toEqual([40, 0, 0, 1, ''])
})

it('keeps what only exists in the app when a sheet is imported again', () => {
  const saved = character({
    picture: 'data:image/webp;base64,AAAA',
    journal: [{ name: 'Session 1', date: '', text: 'We met a frog.' }],
    attacks: [{ name: 'Dagger', bonus: '+5', damage: '1d4' }],
    spells: [{ name: 'Bless', level: 1, notes: 'Use first' }],
    featureList: [{ ...newFeature('Channel'), max: 2, used: 1 }],
  })
  const sheet = character({ level: 5, spells: [{ name: 'Bless', level: 1 }], featureList: [newFeature('Channel', 'New text')] })
  expect(mergeImport(reactive(saved), sheet)).toMatchObject({
    level: 5, journal: saved.journal, picture: saved.picture, attacks: saved.attacks, spells: saved.spells,
    featureList: [{ name: 'Channel', text: 'New text', max: 2, used: 1 }],
  })
})

it('crowns a 20 only on a d20 that counted', () => {
  expect(isNatural20([{ sides: 6, value: 3 }, { sides: 20, value: 20 }])).toBe(true)
  expect(isNatural20([{ sides: 100, value: 20 }, { sides: 20, value: 19 }])).toBe(false)
  expect(isNatural20([{ sides: 20, value: 20, dropped: true }, { sides: 20, value: 4 }])).toBe(false)
})
