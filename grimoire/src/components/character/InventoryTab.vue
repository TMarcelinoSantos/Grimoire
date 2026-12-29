<script setup lang="ts">
import { computed, ref } from 'vue'
import copper from '@/assets/carved/coin-cp.webp'
import electrum from '@/assets/carved/coin-ep.webp'
import gold from '@/assets/carved/coin-gp.webp'
import platinum from '@/assets/carved/coin-pp.webp'
import silver from '@/assets/carved/coin-sp.webp'
import { COIN_KEYS, type Character, type Item } from '@/data/characters'
import { itemImage } from '@/lib/itemArt'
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

const COINS = { pp: platinum, gp: gold, ep: electrum, sp: silver, cp: copper }

const setCoins = (key: (typeof COIN_KEYS)[number], event: Event) => {
  const value = Math.max(0, Math.floor(Number((event.target as HTMLInputElement).value) || 0))
  store.update(props.character.id, (c) => (c.coins[key] = value))
}
</script>

<template>
  <div class="flex flex-col gap-5">
    <div class="flex flex-wrap items-end justify-between gap-3">
      <div class="flex w-full gap-2 sm:w-auto sm:gap-3">
        <label v-for="key in COIN_KEYS" :key="key" class="min-w-0 flex-1 text-center sm:w-16 sm:flex-none">
          <img :src="COINS[key]" alt="" class="mx-auto h-12 object-contain drop-shadow-[0_3px_3px_rgb(0_0_0/0.5)]" />
          <span class="uppercase">{{ key }}</span>
          <input type="number" min="0" class="field text-center" :value="character.coins[key]" @change="setCoins(key, $event)" />
        </label>
      </div>
      <input v-model="query" type="search" class="field max-w-64" placeholder="Search items" aria-label="Search items" />
    </div>

    <form class="grid gap-2 sm:grid-cols-[minmax(0,1fr)_5rem_minmax(0,1fr)_auto]" @submit.prevent="add">
      <input v-model="draft.name" class="field" required placeholder="Item name" aria-label="Item name" />
      <input v-model.number="draft.qty" type="number" min="1" required class="field text-center" aria-label="Quantity" />
      <input v-model="draft.notes" class="field" placeholder="Notes (optional)" aria-label="Notes" />
      <button class="btn btn-seal">Add item</button>
    </form>

    <p v-if="removed" class="row-on flex items-center justify-between px-5 py-2" role="status">
      {{ removed.item.name }} removed
      <button type="button" class="btn" @click="undo">Undo</button>
    </p>

    <div>
      <div class="strip flex justify-between font-medium"><span>Item</span><span class="mr-6 sm:mr-12">Quantity</span></div>
      <p v-if="!rows.length" class="p-3">{{ query ? 'No items match.' : 'The inventory is empty.' }}</p>
      <ul>
        <li v-for="{ item, index } in rows" :key="index" class="row row-pick flex flex-wrap items-center gap-1 py-1.5 sm:flex-nowrap sm:gap-2 sm:px-2">
          <img :src="itemImage(item.name)" alt="" loading="lazy" class="mr-1 size-11 shrink-0 shadow-[0_2px_4px_rgb(0_0_0/0.5)] sm:mr-2" />
          <span class="min-w-0 flex-1 basis-[calc(100%-4rem)] text-xl sm:basis-0 leading-tight break-words">
            {{ item.name }}
            <span v-if="item.notes" class="block text-base italic">{{ item.notes }}</span>
          </span>
          <button type="button" class="btn ml-auto px-2.5 py-0" :disabled="item.qty <= 1" :aria-label="`One less ${item.name}`" @click="changeQty(index, -1)">−</button>
          <span class="w-7 text-center font-semibold">{{ item.qty }}</span>
          <button type="button" class="btn px-2.5 py-0" :aria-label="`One more ${item.name}`" @click="changeQty(index, 1)">+</button>
          <button type="button" class="px-1 opacity-70 sm:px-2 hover:text-madder hover:opacity-100" :aria-label="`Remove ${item.name}`" @click="remove(item, index)">✕</button>
        </li>
      </ul>
    </div>
  </div>
</template>
