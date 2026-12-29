<script setup lang="ts">
import EntryList from '@/components/character/EntryList.vue'
import { PERSON_KINDS, type Character, type Person } from '@/data/characters'
import { fieldValue } from '@/lib/form'

defineProps<{ character: Character }>()
</script>

<template>
  <EntryList
    :character="character"
    field="people"
    title="People and places"
    noun="Person or place"
    empty="Nobody here yet. Write down who you meet, the factions you hear about and the places you visit."
    :create="(name) => ({ name, kind: 'Person', notes: '' })"
  >
    <template #summary="{ item }">{{ item.kind }}</template>
    <template #detail="{ item, edit }">
      <label>
        <span class="font-semibold">Kind</span>
        <select
          class="field mt-1"
          :value="item.kind"
          @change="edit((p) => (p.kind = fieldValue($event) as Person['kind']))"
        >
          <option v-for="kind in PERSON_KINDS" :key="kind">{{ kind }}</option>
        </select>
      </label>
      <label>
        <span class="font-semibold">Notes</span>
        <textarea
          class="field field-sizing-content mt-1 min-h-48"
          placeholder="Who they are, what they want, what they know"
          :value="item.notes"
          @change="edit((p) => (p.notes = fieldValue($event)))"
        />
      </label>
    </template>
  </EntryList>
</template>
