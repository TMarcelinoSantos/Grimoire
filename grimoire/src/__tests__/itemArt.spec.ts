import { expect, it } from 'vitest'
import { itemIcon, itemImage } from '@/lib/itemArt'
import source from '@/lib/itemArt.ts?raw'

it.each([
  ['Clothes, common', 'clothes'],
  ['Leather', 'leather-armor'],
  ['Leather boots', 'boots'],
  ['Rope, silk (50 feet)', 'rope-coil'],
  ['Acid (vial)', 'vial'],
  ['Crossbow bolts', 'arrow-flights'],
  ['Arrow-Catching Shield', 'checked-shield'],
  ['Ring of the Ram', 'diamond-ring'],
  ['Block of incense', 'incense'],
  ['Potion of Greater Healing', 'health-potion'],
  ['Staff of Healing', 'wizard-staff'],
  ['Thieves’ Tools', 'lockpicks'],
  ['Something nobody has heard of', 'swap-bag'],
])('%s gets the %s picture', (item, icon) => expect(itemIcon(item)).toBe(icon))

it('has a picture for every rule', () => {
  const pictures = Object.keys(import.meta.glob('@/assets/items/*.webp')).map((p) => p.split('/').pop())
  const icons = [...source.matchAll(/^ {2}\['([\w-]+)', \//gm)].map((m) => `${m[1]}.webp`)
  expect(icons.length).toBeGreaterThan(100)
  expect(icons.filter((i) => !pictures.includes(i))).toEqual([])
  expect(itemImage('Something nobody has heard of')).toBeTruthy()
})
