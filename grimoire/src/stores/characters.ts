import { ref, toRaw } from 'vue'
import { defineStore } from 'pinia'
import Dexie, { type Table } from 'dexie'
import { blankDetails, type Character } from '@/data/characters'
import { parseFeatures } from '@/lib/parseFeatures'

const db = new Dexie('grimoire') as Dexie & { characters: Table<Character, string> }
db.version(1).stores({ characters: 'id' })

export const useCharacterStore = defineStore('characters', () => {
  const characters = ref<Character[]>([])
  const saveError = ref('')

  async function load() {
    characters.value = (await db.characters.toArray()).map((c) => ({
      ...blankDetails(),
      ...c,
      // Characters saved before features became a list still have them as one text.
      featureList: c.featureList ?? parseFeatures(c.features),
    }))
  }

  async function save(character: Character) {
    await db.characters.put(character)
    await load()
  }

  async function remove(id: string) {
    await db.characters.delete(id)
    characters.value = characters.value.filter((c) => c.id !== id)
  }

  /** Edits one character: the screen updates at once, then the change is saved. */
  async function update(id: string, change: (character: Character) => void) {
    const index = characters.value.findIndex((c) => c.id === id)
    if (index < 0) return
    const next = structuredClone(toRaw(characters.value[index]!))
    change(next)
    characters.value[index] = next
    try {
      await db.characters.put(next)
      saveError.value = ''
    } catch {
      saveError.value = 'Your last change could not be saved.'
    }
  }

  return { characters, saveError, load, save, update, remove }
})
