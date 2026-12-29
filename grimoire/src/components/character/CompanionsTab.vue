<script setup lang="ts">
import EntryList from '@/components/character/EntryList.vue'
import type { Character, Companion } from '@/data/characters'
import { fieldNumber, fieldValue } from '@/lib/form'

defineProps<{ character: Character }>()

const create = (name: string): Companion => ({
  name,
  kind: '',
  hp: { cur: 1, max: 1 },
  ac: 10,
  speed: '30 ft',
  notes: '',
})
const setHp = (c: Companion, cur: number) => (c.hp.cur = Math.min(c.hp.max, Math.max(0, cur)))
</script>

<template>
  <EntryList
    :character="character"
    field="companions"
    title="Companions"
    noun="Companion"
    empty="No companions yet. Familiars, mounts and summoned creatures go here."
    :create="create"
  >
    <template #summary="{ item }">{{ item.kind }} {{ item.hp.cur }}/{{ item.hp.max }} HP</template>
    <template #detail="{ item, edit }">
      <div>
        <p class="text-center">
          <span class="text-4xl font-semibold text-[#ea6a58]">{{ item.hp.cur }}</span> /
          {{ item.hp.max }} HP
        </p>
        <div class="trough my-2">
          <div
            class="glass"
            :style="{ '--glass': '#b3261c', width: `${(item.hp.cur / item.hp.max) * 100}%` }"
          />
        </div>
        <div class="grid grid-cols-4 gap-1.5">
          <button
            v-for="by in [-5, -1, 1, 5]"
            :key="by"
            type="button"
            class="btn px-0"
            :aria-label="by < 0 ? `${-by} damage` : `Heal ${by}`"
            @click="edit((c) => setHp(c, c.hp.cur + by))"
          >
            {{ by > 0 ? '+' : '−' }}{{ Math.abs(by) }}
          </button>
        </div>
      </div>
      <div class="grid grid-cols-3 gap-3">
        <label>
          <span class="font-semibold">Max HP</span>
          <input
            type="number"
            min="1"
            class="field mt-1"
            :value="item.hp.max"
            @change="
              edit((c) => {
                c.hp.max = Math.max(1, fieldNumber($event))
                setHp(c, c.hp.cur)
              })
            "
          />
        </label>
        <label>
          <span class="font-semibold">Armour</span>
          <input
            type="number"
            min="0"
            class="field mt-1"
            :value="item.ac"
            @change="edit((c) => (c.ac = fieldNumber($event)))"
          />
        </label>
        <label>
          <span class="font-semibold">Speed</span>
          <input
            class="field mt-1"
            :value="item.speed"
            @change="edit((c) => (c.speed = fieldValue($event)))"
          />
        </label>
      </div>
      <label>
        <span class="font-semibold">Kind</span>
        <input
          class="field mt-1"
          placeholder="Owl, warhorse, spirit"
          :value="item.kind"
          @change="edit((c) => (c.kind = fieldValue($event)))"
        />
      </label>
      <label>
        <span class="font-semibold">Attacks and notes</span>
        <textarea
          class="field field-sizing-content mt-1 min-h-32"
          :value="item.notes"
          @change="edit((c) => (c.notes = fieldValue($event)))"
        />
      </label>
    </template>
  </EntryList>
</template>
