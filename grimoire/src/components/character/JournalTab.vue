<script setup lang="ts">
import { computed, ref } from 'vue'
import EntryList from '@/components/character/EntryList.vue'
import type { Character } from '@/data/characters'
import { fieldValue } from '@/lib/form'
import { useCharacterStore } from '@/stores/characters'

const props = defineProps<{ character: Character }>()
const store = useCharacterStore()

/** Today as yyyy-mm-dd in the local time zone, the form a date field needs. */
const today = () => new Date().toLocaleDateString('sv')
const showDate = (iso: string) =>
  iso ? new Date(`${iso}T00:00`).toLocaleDateString(undefined, { dateStyle: 'medium' }) : ''

// ---------- quests, open ones first ----------
const quests = computed(() =>
  props.character.quests
    .map((quest, index) => ({ quest, index }))
    .sort((a, b) => Number(a.quest.done) - Number(b.quest.done)),
)
const draft = ref('')
function addQuest() {
  const name = draft.value.trim()
  if (!name) return
  store.update(props.character.id, (c) => c.quests.push({ name, done: false }))
  draft.value = ''
}
</script>

<template>
  <EntryList
    :character="character"
    field="journal"
    title="Journal"
    noun="Entry"
    empty="The journal is empty. Add an entry for each session."
    newest-first
    :create="(name) => ({ name, date: today(), text: '' })"
  >
    <template #summary="{ item }">{{ showDate(item.date) }}</template>
    <template #detail="{ item, edit }">
      <label>
        <span class="font-semibold">Date</span>
        <input
          type="date"
          class="field mt-1 scheme-dark"
          :value="item.date"
          @change="edit((e) => (e.date = fieldValue($event)))"
        />
      </label>
      <label>
        <span class="font-semibold">What happened</span>
        <textarea
          class="field field-sizing-content mt-1 min-h-64 text-lg"
          :value="item.text"
          @change="edit((e) => (e.text = fieldValue($event)))"
        />
      </label>
    </template>

    <template #after>
      <h2 class="rubric mt-4">Quests</h2>
      <form class="flex flex-wrap gap-2" @submit.prevent="addQuest">
        <input
          v-model="draft"
          class="field flex-[1_1_12rem]"
          required
          placeholder="What needs doing"
          aria-label="New quest"
        />
        <button class="btn btn-seal">Add quest</button>
      </form>
      <p v-if="!quests.length">No quests yet.</p>
      <ul>
        <li
          v-for="{ quest, index } in quests"
          :key="index"
          class="row flex items-center gap-3 px-3 py-1.5"
        >
          <button
            type="button"
            class="flex flex-1 items-center gap-3 text-left text-xl font-semibold"
            role="checkbox"
            :aria-checked="quest.done"
            @click="store.update(character.id, (c) => (c.quests[index]!.done = !quest.done))"
          >
            <span class="bezant gem-green shrink-0" :class="{ 'bezant-on': quest.done }" />
            <span :class="{ 'line-through opacity-60': quest.done }">{{ quest.name }}</span>
          </button>
          <button
            type="button"
            class="px-1 text-xl opacity-70 hover:text-madder hover:opacity-100"
            :aria-label="`Remove ${quest.name}`"
            @click="store.update(character.id, (c) => c.quests.splice(index, 1))"
          >
            ✕
          </button>
        </li>
      </ul>
    </template>
  </EntryList>
</template>
