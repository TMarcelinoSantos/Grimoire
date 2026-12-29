<script setup lang="ts">
import { computed, ref } from 'vue'
import DetailLeaf from '@/components/character/DetailLeaf.vue'
import type { Character } from '@/data/characters'
import rules from '@/data/srd-conditions.json'
import { fieldValue } from '@/lib/form'
import { useCharacterStore } from '@/stores/characters'

const props = defineProps<{ character: Character }>()
const store = useCharacterStore()

const CONDITIONS: Record<string, string[]> = rules
const EXHAUSTION = [
  'Disadvantage on ability checks',
  'Speed halved',
  'Disadvantage on attack rolls and saving throws',
  'Hit point maximum halved',
  'Speed reduced to 0',
  'Death',
]

const leaf = ref<InstanceType<typeof DetailLeaf> | null>(null)
const selected = ref(props.character.conditions[0] ?? 'Blinded')
const active = computed(() => props.character.conditions.includes(selected.value))
function select(name: string) {
  selected.value = name
  leaf.value?.show()
}
const toggle = (name: string) =>
  store.update(props.character.id, (c) => {
    c.conditions = c.conditions.includes(name)
      ? c.conditions.filter((n) => n !== name)
      : [...c.conditions, name]
  })
</script>

<template>
  <div class="lg:grid lg:h-full lg:grid-cols-[minmax(0,1fr)_21rem] lg:gap-5">
    <div class="scroll-area flex flex-col gap-6 lg:min-h-0 lg:overflow-y-auto lg:pr-3">
      <section>
        <h2 class="rubric mb-2">Conditions</h2>
        <ul class="grid grid-cols-[repeat(auto-fill,minmax(min(14rem,100%),1fr))] gap-x-6">
          <li
            v-for="(_, name) in CONDITIONS"
            :key="name"
            class="row row-pick flex min-h-12 items-center gap-3 px-3"
            :class="{ 'row-on': name === selected }"
          >
            <button
              type="button"
              :aria-pressed="character.conditions.includes(name)"
              :aria-label="`${name}, active`"
              @click="toggle(name)"
            >
              <span
                class="bezant gem-red !size-7"
                :class="{ 'bezant-on': character.conditions.includes(name) }"
              />
            </button>
            <button
              type="button"
              class="flex-1 self-stretch text-left text-xl font-semibold"
              @click="select(name)"
            >
              {{ name }}
            </button>
          </li>
        </ul>
      </section>

      <section>
        <h2 class="rubric mb-2">Exhaustion</h2>
        <div class="flex flex-wrap items-center gap-1">
          <button
            v-for="n in 6"
            :key="n"
            type="button"
            class="p-0.5"
            :aria-label="`Exhaustion level ${n}`"
            :aria-pressed="character.exhaustion >= n"
            @click="
              store.update(
                character.id,
                (c) => (c.exhaustion = character.exhaustion === n ? n - 1 : n),
              )
            "
          >
            <span
              class="bezant gem-red !size-7"
              :class="{ 'bezant-on': character.exhaustion >= n }"
            />
          </button>
          <span class="ml-2 font-semibold">Level {{ character.exhaustion }} of 6</span>
        </div>
        <ul v-if="character.exhaustion" class="mt-2 list-inside list-disc font-medium">
          <li v-for="effect in EXHAUSTION.slice(0, character.exhaustion)" :key="effect">
            {{ effect }}
          </li>
        </ul>
      </section>

      <section>
        <h2 class="rubric mb-2">Concentration</h2>
        <div class="flex flex-wrap gap-2">
          <input
            class="field flex-[1_1_12rem]"
            aria-label="Spell you are concentrating on"
            placeholder="No spell. Casting one that needs it fills this in"
            :value="character.concentration"
            @change="
              store.update(character.id, (c) => (c.concentration = fieldValue($event).trim()))
            "
          />
          <button
            type="button"
            class="btn"
            :disabled="!character.concentration"
            @click="store.update(character.id, (c) => (c.concentration = ''))"
          >
            End
          </button>
        </div>
        <p class="mt-1 italic">
          When you take damage, roll a Constitution save: DC 10 or half the damage, whichever is
          higher.
        </p>
      </section>
    </div>

    <DetailLeaf ref="leaf" :label="selected">
      <div class="flex flex-col gap-3 text-lg leading-snug">
        <h2 class="font-gothic text-3xl leading-none font-semibold gilt">{{ selected }}</h2>
        <button type="button" class="btn btn-seal text-xl" @click="toggle(selected)">
          {{ active ? 'Remove condition' : 'Mark as active' }}
        </button>
        <ul class="ml-5 flex list-disc flex-col gap-2">
          <li v-for="line in CONDITIONS[selected]" :key="line">{{ line }}</li>
        </ul>
        <p class="text-sm opacity-75">Rules text: SRD 5.1, Wizards of the Coast, CC BY 4.0</p>
      </div>
    </DetailLeaf>
  </div>
</template>
