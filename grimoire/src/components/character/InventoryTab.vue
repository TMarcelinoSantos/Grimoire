<script setup lang="ts">
import { computed, ref } from 'vue'
import { COIN_KEYS, type Character, type Item } from '@/data/characters'
import { useCharacterStore } from '@/stores/characters'

const props = defineProps<{ character: Character }>()
const store = useCharacterStore()

const query = ref('')
const rows = computed(() => {
  const q = query.value.trim().toLowerCase()
  return props.character.inventory
    .map((item, index) => ({ item, index }))
    .filter(({ item }) => `${item.name} ${item.notes}`.toLowerCase().includes(q))
})

const blank = (): Item => ({ name: '', qty: 1, notes: '' })
const draft = ref(blank())
function add() {
  const item = { ...draft.value, name: draft.value.name.trim() }
  if (!item.name) return
  store.update(props.character.id, (c) => c.inventory.push(item))
  draft.value = blank()
}

const changeQty = (index: number, by: number) =>
  store.update(props.character.id, (c) => {
    const item = c.inventory[index]
    if (item) item.qty = Math.max(1, item.qty + by)
  })

const removed = ref<{ item: Item; index: number } | null>(null)
function remove(item: Item, index: number) {
  removed.value = { item: { ...item }, index }
  store.update(props.character.id, (c) => c.inventory.splice(index, 1))
}
function undo() {
  if (!removed.value) return
  const { item, index } = removed.value
  store.update(props.character.id, (c) => c.inventory.splice(index, 0, { ...item }))
  removed.value = null
}

const setCoins = (key: (typeof COIN_KEYS)[number], event: Event) => {
  const value = Math.max(0, Math.floor(Number((event.target as HTMLInputElement).value) || 0))
  store.update(props.character.id, (c) => (c.coins[key] = value))
}
</script>

<template>
  <div class="flex flex-col gap-5">
    <div class="flex flex-wrap items-end justify-between gap-3">
      <div class="flex w-full gap-2 sm:w-auto">
        <label v-for="key in COIN_KEYS" :key="key" class="min-w-0 flex-1 text-center sm:w-14 sm:flex-none text-xs text-white/60 uppercase">
          {{ key }}
          <input type="number" min="0" class="field mt-1 text-center" :value="character.coins[key]" @change="setCoins(key, $event)" />
        </label>
      </div>
      <input v-model="query" type="search" class="field max-w-60" placeholder="Search items" aria-label="Search items" />
    </div>

    <form class="grid gap-2 sm:grid-cols-[minmax(0,1fr)_5rem_minmax(0,1fr)_auto]" @submit.prevent="add">
      <input v-model="draft.name" class="field" required placeholder="Item name" aria-label="Item name" />
      <input v-model.number="draft.qty" type="number" min="1" required class="field text-center" aria-label="Quantity" />
      <input v-model="draft.notes" class="field" placeholder="Notes (optional)" aria-label="Notes" />
      <button class="chip chip-on">Add item</button>
    </form>

    <p v-if="removed" class="flex items-center justify-between rounded-xl bg-white/10 px-4 py-2 text-sm" role="status">
      {{ removed.item.name }} removed
      <button type="button" class="chip" @click="undo">Undo</button>
    </p>

    <p v-if="!rows.length" class="text-sm text-white/60">{{ query ? 'No items match.' : 'The inventory is empty.' }}</p>
    <ul>
      <li v-for="{ item, index } in rows" :key="index" class="flex items-center gap-2 border-b border-white/10 py-2">
        <span class="min-w-0 flex-1 break-words">
          {{ item.name }}
          <span v-if="item.notes" class="block text-xs text-white/60">{{ item.notes }}</span>
        </span>
        <button type="button" class="chip" :disabled="item.qty <= 1" :aria-label="`One less ${item.name}`" @click="changeQty(index, -1)">−</button>
        <span class="w-8 text-center">{{ item.qty }}</span>
        <button type="button" class="chip" :aria-label="`One more ${item.name}`" @click="changeQty(index, 1)">+</button>
        <button type="button" class="px-2 text-white/50 hover:text-white" :aria-label="`Remove ${item.name}`" @click="remove(item, index)">✕</button>
      </li>
    </ul>
  </div>
</template>
