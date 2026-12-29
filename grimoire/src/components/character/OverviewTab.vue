<script setup lang="ts">
import { ABILITY_KEYS, SKILLS, type AbilityKey, type Character } from '@/data/characters'
import { fmt, mod, profBonus } from '@/lib/rules'
import { useCharacterStore } from '@/stores/characters'

const props = defineProps<{ character: Character }>()
const store = useCharacterStore()

// shortcut: proficient or not; add a third state when expertise is needed.
const bonus = (ability: AbilityKey, proficient: boolean) =>
  fmt(mod(props.character.abilities[ability]) + (proficient ? profBonus(props.character.level) : 0))

const setText = (key: 'features' | 'proficiencies', event: Event) =>
  store.update(props.character.id, (c) => (c[key] = (event.target as HTMLTextAreaElement).value))
</script>

<template>
  <div class="flex flex-col gap-6">
    <p class="text-sm text-white/60">
      Proficiency bonus <span class="text-white">{{ fmt(profBonus(character.level)) }}</span>
      <template v-if="character.background"> · {{ character.background }}</template>
      <template v-if="character.alignment"> · {{ character.alignment }}</template>
    </p>

    <section>
      <h2 class="mb-2 font-medium">Saving throws</h2>
      <div class="grid grid-cols-3 gap-2 sm:grid-cols-6">
        <div
          v-for="key in ABILITY_KEYS"
          :key="key"
          class="tile items-center"
          :style="character.saves.includes(key) ? { borderColor: character.accent } : {}"
        >
          <span class="tile-label uppercase">{{ key }}</span>
          <span class="tile-value">{{ bonus(key, character.saves.includes(key)) }}</span>
          <span v-if="character.saves.includes(key)" class="sr-only">proficient</span>
        </div>
      </div>
    </section>

    <section>
      <h2 class="mb-2 font-medium">Skills</h2>
      <div class="grid gap-x-6 sm:grid-cols-2 xl:grid-cols-3">
        <div
          v-for="(ability, skill) in SKILLS"
          :key="skill"
          class="flex items-center gap-2.5 border-b border-white/10 py-1.5 text-sm"
        >
          <span
            class="size-2.5 rounded-full border border-white/40"
            :style="character.skills.includes(skill) ? { background: character.accent, borderColor: character.accent } : {}"
          />
          <span class="flex-1">{{ skill }} <span class="text-xs text-white/50 uppercase">{{ ability }}</span></span>
          <span class="font-medium">{{ bonus(ability, character.skills.includes(skill)) }}</span>
          <span v-if="character.skills.includes(skill)" class="sr-only">proficient</span>
        </div>
      </div>
    </section>

    <label class="block">
      <span class="mb-2 block font-medium">Features and traits</span>
      <textarea class="field field-sizing-content min-h-24" :value="character.features" @change="setText('features', $event)" />
    </label>
    <label class="block">
      <span class="mb-2 block font-medium">Other proficiencies and languages</span>
      <textarea class="field field-sizing-content min-h-24" :value="character.proficiencies" @change="setText('proficiencies', $event)" />
    </label>
  </div>
</template>
