<script setup lang="ts">
import EntryList from '@/components/character/EntryList.vue'
import type { Character, Feature } from '@/data/characters'
import { fieldNumber, fieldValue } from '@/lib/form'
import { newFeature } from '@/lib/parseFeatures'

defineProps<{ character: Character }>()

function setMax(feature: Feature, max: number) {
  feature.max = Math.min(20, max)
  feature.used = Math.min(feature.used, feature.max)
}
</script>

<template>
  <EntryList
    :character="character"
    field="featureList"
    title="Features and traits"
    noun="Feature"
    empty="No features yet. Add one above, or import a sheet that lists them."
    :create="(name) => newFeature(name)"
  >
    <template #summary="{ item }">
      <template v-if="item.max">{{ item.max - item.used }} of {{ item.max }} left</template>
    </template>
    <template #detail="{ item, edit }">
      <div v-if="item.max" class="flex flex-wrap items-center gap-1">
        <button
          v-for="n in item.max"
          :key="n"
          type="button"
          class="p-0.5"
          :aria-label="
            n <= item.max - item.used ? `Use ${item.name}` : `Restore one use of ${item.name}`
          "
          @click="
            edit(
              (f) =>
                (f.used = Math.min(
                  f.max,
                  Math.max(0, f.used + (n <= item.max - item.used ? 1 : -1)),
                )),
            )
          "
        >
          <span class="bezant !size-8" :class="{ 'bezant-on': n <= item.max - item.used }" />
        </button>
        <span class="ml-2">{{ item.max - item.used }} of {{ item.max }} left</span>
      </div>
      <div class="grid grid-cols-2 gap-3">
        <label>
          <span class="font-semibold">Uses</span>
          <input
            type="number"
            min="0"
            max="20"
            class="field mt-1"
            :value="item.max"
            @change="edit((f) => setMax(f, fieldNumber($event)))"
          />
        </label>
        <label>
          <span class="font-semibold">Back after</span>
          <select
            class="field mt-1"
            :value="item.reset"
            @change="edit((f) => (f.reset = fieldValue($event) as Feature['reset']))"
          >
            <option value="short">Short rest</option>
            <option value="long">Long rest</option>
          </select>
        </label>
      </div>
      <p v-if="!item.max" class="text-base italic">
        Leave uses at 0 for something you can always do.
      </p>
      <label>
        <span class="font-semibold">Description</span>
        <textarea
          class="field field-sizing-content mt-1 min-h-32 text-lg"
          :value="item.text"
          @change="edit((f) => (f.text = fieldValue($event)))"
        />
      </label>
    </template>
  </EntryList>
</template>
