import { expect, it } from 'vitest'
import { loadCompendium, searchEntries } from '@/lib/compendium'

const all = await loadCompendium()
const names = (list: { name: string }[]) => list.map((e) => e.name)

it('puts articles with the words in the title before those that only mention them', () => {
  const { named, mentioned } = searchEntries(all, 'Fire')
  expect(named[0]!.name).toMatch(/^Fire/)
  expect(names(named)).toContain('Wall of Fire')
  expect(names(mentioned)).toContain('Burning Hands')
  expect(names(named)).not.toContain('Burning Hands')
})

it('needs every word, across the title, the figures and the text', () => {
  const { named, mentioned } = searchEntries(all, 'fire 3rd-level evocation')
  expect(named).toEqual([])
  expect(names(mentioned)).toContain('Fireball')
  expect(searchEntries(all, 'fire zzz').mentioned).toEqual([])
  // "Hit points" labels every monster, so it must not match by itself.
  expect(names(searchEntries(all, 'hit points').mentioned)).not.toContain('Commoner')
})

it('lists everything when nothing is typed, and every link leads to an article', () => {
  expect(searchEntries(all, ' ').named).toHaveLength(all.length)
  const paths = new Set(all.map((e) => `/compendium/${e.kind}/${e.id}`))
  const links = all.flatMap((e) => [...JSON.stringify([e.facts, e.html]).matchAll(/href=\\"([^"\\]+)/g)].map((m) => m[1]!))
  expect(links.length).toBeGreaterThan(1000)
  expect(links.filter((l) => !paths.has(l))).toEqual([])
})
