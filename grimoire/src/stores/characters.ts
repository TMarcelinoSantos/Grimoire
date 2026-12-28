import { ref } from 'vue'
import { defineStore } from 'pinia'
import Dexie, { type Table } from 'dexie'
import type { Character } from '@/data/characters'

const db = new Dexie('grimoire') as Dexie & { characters: Table<Character, string> }
db.version(1).stores({ characters: 'id' })

export const useCharacterStore = defineStore('characters', () => {
  const characters = ref<Character[]>([])

  async function load() {
    characters.value = await db.characters.toArray()
  }

  async function save(character: Character) {
    await db.characters.put(character)
    await load()
  }

  return { characters, load, save }
})