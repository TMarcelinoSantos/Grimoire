// shortcut: sample characters until PDF import and saving exist.
export type CharacterClass =
  | 'Barbarian' | 'Bard' | 'Cleric' | 'Druid' | 'Fighter' | 'Monk'
  | 'Paladin' | 'Ranger' | 'Rogue' | 'Sorcerer' | 'Warlock' | 'Wizard'

export interface Character {
  id: string
  name: string
  race: string
  cls: CharacterClass
  level: number
  hp: { cur: number; max: number }
  ac: number
  speed: number
  abilities: Abilities
  feature: string
  accent: string
  portrait: string
}

export const ABILITY_KEYS = ['str', 'dex', 'con', 'int', 'wis', 'cha'] as const
export type Abilities = Record<(typeof ABILITY_KEYS)[number], number>

// shortcut: one standard-array spread per class instead of per-character scores.
const CLASS_ABILITIES: Record<CharacterClass, number[]> = {
  Barbarian: [15, 13, 14, 8, 12, 10],
  Bard: [8, 14, 12, 10, 13, 15],
  Cleric: [14, 8, 13, 10, 15, 12],
  Druid: [8, 12, 14, 10, 15, 13],
  Fighter: [15, 12, 14, 8, 13, 10],
  Monk: [10, 15, 13, 8, 14, 12],
  Paladin: [15, 8, 13, 10, 12, 14],
  Ranger: [12, 15, 13, 8, 14, 10],
  Rogue: [8, 15, 13, 12, 10, 14],
  Sorcerer: [8, 13, 14, 10, 12, 15],
  Warlock: [8, 13, 14, 12, 10, 15],
  Wizard: [8, 13, 14, 15, 12, 10],
}

const CLASS_FEATURE: Record<CharacterClass, string> = {
  Barbarian: 'Rage',
  Bard: 'Bardic Inspiration',
  Cleric: 'Channel Divinity',
  Druid: 'Wild Shape',
  Fighter: 'Action Surge',
  Monk: 'Ki',
  Paladin: 'Divine Smite',
  Ranger: 'Favored Enemy',
  Rogue: 'Sneak Attack',
  Sorcerer: 'Font of Magic',
  Warlock: 'Pact Magic',
  Wizard: 'Arcane Recovery',
}

const speedFor = (race: string) =>
  /dwarf|halfling|gnome/i.test(race) ? 25 : /wood elf/i.test(race) ? 35 : 30

// Each class has its own hover color and portrait in public/portraits/<class>.svg.
export const CLASS_ACCENT: Record<CharacterClass, string> = {
  Barbarian: '#ff7043',
  Bard: '#ff5cc8',
  Cleric: '#ffd54a',
  Druid: '#6fdc5a',
  Fighter: '#ff6a3d',
  Monk: '#3fe0d0',
  Paladin: '#ffe082',
  Ranger: '#a5d65a',
  Rogue: '#2fd07f',
  Sorcerer: '#ff8a3d',
  Warlock: '#b07aff',
  Wizard: '#5b7bff',
}

export const classDetails = (cls: CharacterClass) => ({
  feature: CLASS_FEATURE[cls],
  accent: CLASS_ACCENT[cls],
  portrait: `/portraits/${cls.toLowerCase()}.svg`,
})

type Row = [name: string, race: string, cls: CharacterClass, level: number, hp: number, maxHp: number, ac: number]

const ROWS: Row[] = [
  ['Lyra Moonwhisper', 'High Elf', 'Wizard', 5, 27, 27, 13],
  ['Brakka Emberforge', 'Mountain Dwarf', 'Fighter', 5, 38, 49, 18],
  ['Sable Quickfingers', 'Lightfoot Halfling', 'Rogue', 4, 11, 31, 15],
  ['Thorne Ashveil', 'Half-Orc', 'Barbarian', 6, 61, 68, 14],
  ['Elowen Brightsong', 'Half-Elf', 'Bard', 4, 22, 27, 14],
  ['Brother Aldric', 'Human', 'Cleric', 5, 38, 38, 18],
  ['Fennick Mossroot', 'Wood Elf', 'Druid', 3, 20, 24, 14],
  ['Kaida Stormpalm', 'Human', 'Monk', 5, 33, 38, 16],
  ['Cedric Valemont', 'Human', 'Paladin', 6, 52, 58, 20],
  ['Wren Hollowmere', 'Wood Elf', 'Ranger', 4, 30, 36, 15],
  ['Ignatius Vael', 'Tiefling', 'Sorcerer', 5, 24, 32, 12],
  ['Morrigan Blackthorn', 'Tiefling', 'Warlock', 4, 18, 27, 13],
  ['Grommash Ironhide', 'Hill Dwarf', 'Cleric', 3, 26, 27, 16],
  ['Pip Tumbleweed', 'Rock Gnome', 'Wizard', 2, 12, 12, 12],
  ['Zara Nightbloom', 'Drow', 'Rogue', 7, 41, 45, 16],
  ['Torvin Stonebrew', 'Mountain Dwarf', 'Barbarian', 3, 35, 35, 15],
  ['Seraphine Dawnlight', 'Half-Elf', 'Paladin', 4, 36, 40, 18],
  ['Kestrel Windrunner', 'Half-Elf', 'Ranger', 6, 49, 52, 16],
  ['Lilith Embervane', 'Dragonborn', 'Sorcerer', 3, 17, 20, 13],
  ['Obadiah Crowe', 'Human', 'Warlock', 6, 39, 45, 13],
]

export const sampleCharacters: Character[] = ROWS.map(([name, race, cls, level, cur, max, ac]) => ({
  id: name.toLowerCase().replace(/[^a-z]+/g, '-'),
  name,
  race,
  cls,
  level,
  hp: { cur, max },
  ac,
  speed: speedFor(race),
  abilities: Object.fromEntries(ABILITY_KEYS.map((k, i) => [k, CLASS_ABILITIES[cls][i]!])) as Abilities,
  ...classDetails(cls),
}))
