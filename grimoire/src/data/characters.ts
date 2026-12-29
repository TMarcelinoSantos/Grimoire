export type CharacterClass =
  | 'Barbarian' | 'Bard' | 'Cleric' | 'Druid' | 'Fighter' | 'Monk'
  | 'Paladin' | 'Ranger' | 'Rogue' | 'Sorcerer' | 'Warlock' | 'Wizard'

export interface Character {
  id: string
  name: string
  race: string
  cls: CharacterClass
  level: number
  hp: { cur: number; max: number; temp?: number; deathSaves?: { successes: number; failures: number } }
  ac: number
  speed: number
  abilities: Abilities
  feature: string
  accent: string
  portrait: string
  /** The player's own picture, as a data URL. */
  picture?: string
  subclass: string
  background: string
  alignment: string
  /** Saving throws and skills the character is proficient in. */
  saves: AbilityKey[]
  skills: string[]
  attacks: Attack[]
  spells: Spell[]
  /** Spell slots per level: slots[0] is level 1. */
  slots: { max: number; used: number }[]
  inventory: Item[]
  coins: Record<(typeof COIN_KEYS)[number], number>
  proficiencies: string
  /** The features exactly as imported; the app shows and edits `featureList`. */
  features: string
  featureList: Feature[]
  story: Record<StoryKey, string>
  /** SRD condition names. Exhaustion has levels, so it is kept apart. */
  conditions: string[]
  exhaustion: number
  /** The spell being concentrated on, or empty. */
  concentration: string
  companions: Companion[]
  journal: JournalEntry[]
  quests: Quest[]
  people: Person[]
}

export interface Feature {
  name: string
  text: string
  /** Uses between rests; 0 when it can be used freely. */
  max: number
  used: number
  reset: 'short' | 'long'
}

export interface Companion {
  name: string
  kind: string
  hp: { cur: number; max: number }
  ac: number
  speed: string
  notes: string
}

export interface JournalEntry {
  name: string
  /** ISO date, or empty. */
  date: string
  text: string
}

export interface Quest {
  name: string
  done: boolean
}

export const PERSON_KINDS = ['Person', 'Faction', 'Place'] as const
export interface Person {
  name: string
  kind: (typeof PERSON_KINDS)[number]
  notes: string
}

export interface Attack {
  name: string
  bonus: string
  damage: string
  range?: string
  notes?: string
}

export interface Spell {
  name: string
  level: number
  notes?: string
}

export interface Item {
  name: string
  qty: number
  notes: string
}

export const COIN_KEYS = ['pp', 'gp', 'ep', 'sp', 'cp'] as const

// Keys match the field names in the PDF template.
export const STORY_FIELDS = {
  'personality-traits': 'Personality',
  ideals: 'Ideals',
  bonds: 'Bonds',
  flaws: 'Flaws',
  backstory: 'Backstory',
  allies: 'Allies',
  age: 'Age',
  height: 'Height',
  weight: 'Weight',
  eyes: 'Eyes',
  skin: 'Skin',
  hair: 'Hair',
} as const
export type StoryKey = keyof typeof STORY_FIELDS

export const ABILITY_KEYS = ['str', 'dex', 'con', 'int', 'wis', 'cha'] as const
export type AbilityKey = (typeof ABILITY_KEYS)[number]
export type Abilities = Record<AbilityKey, number>

export const SKILLS: Record<string, AbilityKey> = {
  Acrobatics: 'dex',
  'Animal Handling': 'wis',
  Arcana: 'int',
  Athletics: 'str',
  Deception: 'cha',
  History: 'int',
  Insight: 'wis',
  Intimidation: 'cha',
  Investigation: 'int',
  Medicine: 'wis',
  Nature: 'int',
  Perception: 'wis',
  Performance: 'cha',
  Persuasion: 'cha',
  Religion: 'int',
  'Sleight of Hand': 'dex',
  Stealth: 'dex',
  Survival: 'wis',
}

export const SPELL_ABILITY: Partial<Record<CharacterClass, AbilityKey>> = {
  Bard: 'cha',
  Cleric: 'wis',
  Druid: 'wis',
  Paladin: 'cha',
  Ranger: 'wis',
  Sorcerer: 'cha',
  Warlock: 'cha',
  Wizard: 'int',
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

/** The fields a sheet may leave empty. Also completes characters saved before these fields existed. */
export const blankDetails = () => ({
  subclass: '',
  background: '',
  alignment: '',
  saves: [] as AbilityKey[],
  skills: [] as string[],
  attacks: [] as Attack[],
  spells: [] as Spell[],
  slots: Array.from({ length: 9 }, () => ({ max: 0, used: 0 })),
  inventory: [] as Item[],
  coins: { pp: 0, gp: 0, ep: 0, sp: 0, cp: 0 },
  proficiencies: '',
  features: '',
  featureList: [] as Feature[],
  conditions: [] as string[],
  exhaustion: 0,
  concentration: '',
  companions: [] as Companion[],
  journal: [] as JournalEntry[],
  quests: [] as Quest[],
  people: [] as Person[],
  story: Object.fromEntries(Object.keys(STORY_FIELDS).map((k) => [k, ''])) as Record<StoryKey, string>,
})
