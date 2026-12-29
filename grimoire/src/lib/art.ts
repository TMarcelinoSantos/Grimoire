import type { CharacterClass } from '@/data/characters'

const files = import.meta.glob<string>('@/assets/carved/{die,initial,medal,shield}-*.webp', {
  eager: true,
  import: 'default',
  query: '?url',
})
const art = (name: string) => files[`/src/assets/carved/${name}.webp`]

export const shield = (cls: CharacterClass) => art(`shield-${cls.toLowerCase()}`)

export const medal = (name: string) => art(`medal-${name.toLowerCase()}`)
export const dieImage = (sides: number) => art(`die-${sides}`)

const miniatures = import.meta.glob<string>('@/assets/illuminations/*-{page,thumb}.webp', {
  eager: true,
  import: 'default',
  query: '?url',
})
/** A miniature from a medieval manuscript: whole for an article, or a small square for a list. */
export const miniature = (name: string, size: 'page' | 'thumb') =>
  miniatures[`/src/assets/illuminations/${name}-${size}.webp`]

/** The carved capital for a name; accents are ignored, so "Érica" gets an E. */
export const initial = (text: string) =>
  art(`initial-${text.normalize('NFD').match(/[a-z]/i)?.[0].toLowerCase()}`)
