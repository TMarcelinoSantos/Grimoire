<script setup lang="ts">
import { ref } from 'vue'
import type { Attack, Character } from '@/data/characters'
import { useCharacterStore } from '@/stores/characters'

const props = defineProps<{ character: Character }>()
const store = useCharacterStore()

const blank = (): Attack => ({ name: '', bonus: '', damage: '' })
const draft = ref(blank())

function add() {
  const attack = { ...draft.value, name: draft.value.name.trim() }
  if (!attack.name) return
  store.update(props.character.id, (c) => c.attacks.push(attack))
  draft.value = blank()
}
</script>

<template>
  <div class="flex flex-col gap-5">
    <p v-if="!character.attacks.length" class="text-sm text-white/60">
      No attacks yet. Add one below. Spells are in the Spells tab.
    </p>
    <ul v-else>
      <li
        v-for="(attack, i) in character.attacks"
        :key="i"
        class="flex items-center gap-4 border-b border-white/10 py-2.5"
      >
        <span class="flex-1 font-medium">{{ attack.name }}</span>
        <span v-if="attack.bonus" class="text-sm">{{ attack.bonus }} to hit</span>
        <span class="text-sm text-white/60">{{ attack.damage }}</span>
        <button
          type="button"
          class="chip"
          :aria-label="`Remove ${attack.name}`"
          @click="store.update(character.id, (c) => c.attacks.splice(i, 1))"
        >
          Remove
        </button>
      </li>
    </ul>

    <form class="grid gap-2 sm:grid-cols-[minmax(0,1fr)_6rem_10rem_auto]" @submit.prevent="add">
      <input v-model="draft.name" class="field" required placeholder="Attack name" aria-label="Attack name" />
      <input v-model="draft.bonus" class="field" placeholder="+5" aria-label="Attack bonus" />
      <input v-model="draft.damage" class="field" placeholder="1d8+3 slashing" aria-label="Damage" />
      <button class="chip chip-on">Add attack</button>
    </form>
  </div>
</template>
