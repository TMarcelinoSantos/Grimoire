<script setup lang="ts">
import { computed, ref } from 'vue'
import { SPELL_ABILITY, type Character } from '@/data/characters'
import { fmt, mod, profBonus } from '@/lib/rules'
import { useCharacterStore } from '@/stores/characters'

const props = defineProps<{ character: Character }>()
const store = useCharacterStore()

const attackBonus = computed(() => {
  const ability = SPELL_ABILITY[props.character.cls]
  return ability && mod(props.character.abilities[ability]) + profBonus(props.character.level)
})

const query = ref('')
const levels = computed(() => {
  const q = query.value.trim().toLowerCase()
  return Array.from({ length: 10 }, (_, level) => ({
    level,
    slot: props.character.slots[level - 1],
    spells: props.character.spells
      .filter((s) => s.level === level && s.name.toLowerCase().includes(q))
      .sort((a, b) => a.name.localeCompare(b.name)),
  })).filter((l) => l.spells.length || (!q && l.slot?.max))
})

const useSlots = (level: number, count: number) =>
  store.update(props.character.id, (c) => {
    const slot = c.slots[level - 1]
    if (slot) slot.used = Math.min(slot.max, Math.max(0, slot.used + count))
  })

const name = ref('')
const level = ref(0)
const message = ref('')
function add() {
  const spell = { name: name.value.trim(), level: level.value }
  if (!spell.name) return
  if (props.character.spells.some((s) => s.name.toLowerCase() === spell.name.toLowerCase())) {
    message.value = `${spell.name} is already in the list.`
    return
  }
  store.update(props.character.id, (c) => c.spells.push(spell))
  name.value = ''
  message.value = ''
}

const remove = (spell: string) =>
  store.update(props.character.id, (c) => (c.spells = c.spells.filter((s) => s.name !== spell)))
</script>

<template>
  <div class="flex flex-col gap-6">
    <div class="flex flex-wrap items-center justify-between gap-3">
      <p v-if="attackBonus !== undefined" class="text-sm text-white/60">
        Save DC <span class="text-white">{{ 8 + attackBonus }}</span> · Spell attack
        <span class="text-white">{{ fmt(attackBonus) }}</span>
      </p>
      <input v-model="query" type="search" class="field max-w-60" placeholder="Search spells" aria-label="Search spells" />
    </div>

    <p v-if="!levels.length" class="text-sm text-white/60">{{ query ? 'No spells match.' : 'No spells yet.' }}</p>

    <section v-for="group in levels" :key="group.level">
      <div class="mb-2 flex items-center justify-between gap-3">
        <h2 class="font-medium">{{ group.level ? `Level ${group.level}` : 'Cantrips' }}</h2>
        <div v-if="group.slot?.max" class="flex items-center gap-2.5">
          <span class="text-xs text-white/60">{{ group.slot.max - group.slot.used }} of {{ group.slot.max }} slots left</span>
          <button
            v-for="n in group.slot.max"
            :key="n"
            type="button"
            class="size-4 rotate-45 rounded-[3px] border"
            :style="{
              borderColor: character.accent,
              background: n <= group.slot.max - group.slot.used ? character.accent : 'transparent',
            }"
            :aria-label="n <= group.slot.max - group.slot.used ? `Use a level ${group.level} slot` : `Restore a level ${group.level} slot`"
            @click="useSlots(group.level, n <= group.slot.max - group.slot.used ? 1 : -1)"
          />
        </div>
      </div>
      <ul class="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
        <li v-for="spell in group.spells" :key="spell.name" class="tile flex-row items-center gap-2 px-3 text-sm">
          <span class="flex-1">{{ spell.name }}</span>
          <button
            v-if="group.level"
            type="button"
            class="chip"
            :disabled="!group.slot || group.slot.used >= group.slot.max"
            :aria-label="`Cast ${spell.name}`"
            @click="useSlots(group.level, 1)"
          >
            Cast
          </button>
          <button type="button" class="px-1 text-white/50 hover:text-white" :aria-label="`Remove ${spell.name}`" @click="remove(spell.name)">✕</button>
        </li>
      </ul>
    </section>

    <form class="grid gap-2 sm:grid-cols-[minmax(0,1fr)_8rem_auto]" @submit.prevent="add">
      <input v-model="name" class="field" required placeholder="Spell name" aria-label="Spell name" />
      <select v-model="level" class="field" aria-label="Spell level">
        <option :value="0">Cantrip</option>
        <option v-for="n in 9" :key="n" :value="n">Level {{ n }}</option>
      </select>
      <button class="chip chip-on">Add spell</button>
      <p v-if="message" class="text-sm text-white/60" role="status">{{ message }}</p>
    </form>
  </div>
</template>
