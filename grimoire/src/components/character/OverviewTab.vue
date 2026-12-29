<script setup lang="ts">
import { ABILITY_KEYS, SKILLS, type AbilityKey, type Character } from '@/data/characters'
import { fmt, mod, profBonus } from '@/lib/rules'
import { useCharacterStore } from '@/stores/characters'
import { useRollStore } from '@/stores/rolls'

const props = defineProps<{ character: Character }>()
const store = useCharacterStore()
const rolls = useRollStore()

// shortcut: proficient or not; add a third state when expertise is needed.
const bonus = (ability: AbilityKey, proficient: boolean) =>
  mod(props.character.abilities[ability]) + (proficient ? profBonus(props.character.level) : 0)

const setProficiencies = (event: Event) =>
  store.update(
    props.character.id,
    (c) => (c.proficiencies = (event.target as HTMLTextAreaElement).value),
  )
</script>

<template>
  <div class="flex flex-col gap-7">
    <p class="italic">
      Proficiency bonus <strong class="not-italic">{{ fmt(profBonus(character.level)) }}</strong>
      <template v-if="character.background"> · {{ character.background }}</template>
      <template v-if="character.alignment"> · {{ character.alignment }}</template>
      · Select a saving throw or skill to roll it
    </p>

    <section>
      <h2 class="rubric mb-2">Saving throws</h2>
      <div class="grid grid-cols-3 gap-2 sm:grid-cols-6">
        <button
          v-for="key in ABILITY_KEYS"
          :key="key"
          type="button"
          class="tile"
          :class="{ 'tile-on': character.saves.includes(key) }"
          @click="
            rolls.check(
              `${key.toUpperCase()} saving throw`,
              bonus(key, character.saves.includes(key)),
            )
          "
        >
          <span class="tile-label capitalize">{{ key }}</span>
          <span class="tile-value">{{ fmt(bonus(key, character.saves.includes(key))) }}</span>
          <span v-if="character.saves.includes(key)" class="sr-only">proficient</span>
        </button>
      </div>
    </section>

    <section>
      <h2 class="rubric mb-2">Skills</h2>
      <div class="grid gap-x-8 sm:grid-cols-2 xl:grid-cols-3">
        <button
          v-for="(ability, skill) in SKILLS"
          :key="skill"
          type="button"
          class="row row-pick flex items-center gap-2.5 py-1 text-left"
          @click="rolls.check(skill, bonus(ability, character.skills.includes(skill)))"
        >
          <span class="bezant gem-red" :class="{ 'bezant-on': character.skills.includes(skill) }" />
          <span class="flex-1"
            >{{ skill }}
            <span class="text-base capitalize italic opacity-75">{{ ability }}</span></span
          >
          <span class="font-semibold">{{
            fmt(bonus(ability, character.skills.includes(skill)))
          }}</span>
          <span v-if="character.skills.includes(skill)" class="sr-only">proficient</span>
        </button>
      </div>
    </section>

    <label class="block">
      <span class="rubric mb-2 block">Other proficiencies and languages</span>
      <textarea
        class="field field-sizing-content min-h-24 px-4 py-3 text-lg leading-snug"
        :value="character.proficiencies"
        @change="setProficiencies"
      />
    </label>
  </div>
</template>
