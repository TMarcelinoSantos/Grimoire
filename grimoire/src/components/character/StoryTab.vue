<script setup lang="ts">
import { STORY_FIELDS, type Character, type StoryKey } from '@/data/characters'
import { useCharacterStore } from '@/stores/characters'

const props = defineProps<{ character: Character }>()
const store = useCharacterStore()

const LONG: StoryKey[] = ['personality-traits', 'ideals', 'bonds', 'flaws', 'backstory', 'allies']

const set = (key: StoryKey, event: Event) =>
  store.update(props.character.id, (c) => (c.story[key] = (event.target as HTMLInputElement).value))
</script>

<template>
  <div class="grid grid-cols-6 gap-x-6 gap-y-5">
    <label
      v-for="(label, key) in STORY_FIELDS"
      :key="key"
      :class="key === 'backstory' ? 'col-span-6' : LONG.includes(key) ? 'col-span-6 sm:col-span-3' : 'col-span-3 sm:col-span-2'"
    >
      <span class="rubric block">{{ label }}</span>
      <textarea
        v-if="LONG.includes(key)"
        class="field field-sizing-content mt-1 min-h-20 px-4 py-3 text-lg leading-snug"
        :value="character.story[key]"
        @change="set(key, $event)"
      />
      <input v-else class="field mt-1" :value="character.story[key]" @change="set(key, $event)" />
    </label>
  </div>
</template>
