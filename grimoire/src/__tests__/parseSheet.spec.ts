import { describe, expect, it } from 'vitest'
import { parseSheet } from '@/lib/parseSheet'

const sheet = {
  'character-name': 'Grog, son of Grug', race: 'Grung', 'class-level': 'Cleric [Twilight Domain] (3)',
  'hp-current': '24', 'hp-max': '29', ac: '16', speed: '25', str: '-1', 'str-mod': '8',
  'dex-mod': '17', 'con-mod': '16', 'int-mod': '8', 'wis-mod': '15', 'cha-mod': '8',
  'wis-save-check': 'Yes', 'insight-check': 'Yes', 'spell-slots-1-1': '4', 'spell-slots-1-2': '4',
  'spells-0-1-1': 'Guidance', 'spells-1-10-1': 'Faerie Fire (Domain)', gp: '5',
  'features-and-traits': 'Clothes, common\nRations (1 day) x10\n\nShield',
}

describe('parseSheet', () => {
  it('reads class, level, HP and ability scores', () => {
    expect(parseSheet(sheet)).toMatchObject({
      cls: 'Cleric', subclass: 'Twilight Domain', level: 3, hp: { cur: 24, max: 29, temp: 0 },
      abilities: { str: 8, dex: 17, wis: 15 }, saves: ['wis'], skills: ['Insight'],
    })
  })
  it('reads spells, slots, items and coins', () => {
    const c = parseSheet(sheet)
    expect(c.spells).toEqual([{ name: 'Guidance', level: 0 }, { name: 'Faerie Fire (Domain)', level: 1 }])
    expect(c.slots[0]).toEqual({ max: 4, used: 0 })
    expect(c.inventory.map((i) => [i.name, i.qty])).toEqual([['Clothes, common', 1], ['Rations (1 day)', 10], ['Shield', 1]])
    expect(c.coins.gp).toBe(5)
  })
  it('refuses unknown layouts, classes and swapped modifiers', () => {
    expect(() => parseSheet({ CharacterName: 'X' })).toThrow('not supported')
    expect(() => parseSheet({ ...sheet, 'class-level': 'Artificer (2)' })).toThrow('Unsupported class')
    expect(() => parseSheet({ ...sheet, 'dex-mod': '+3' })).toThrow('dex-mod')
  })
})
