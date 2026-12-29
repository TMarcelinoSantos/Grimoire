<script setup lang="ts">
import { computed, ref } from 'vue'
import DetailLeaf from '@/components/character/DetailLeaf.vue'
import type { Attack, Character } from '@/data/characters'
import { rollText } from '@/lib/dice'
import { useCharacterStore } from '@/stores/characters'
import { useRollStore } from '@/stores/rolls'

const props = defineProps<{ character: Character }>()
const store = useCharacterStore()
const rolls = useRollStore()

const blank = (): Attack => ({ name: '', bonus: '', damage: '' })
const draft = ref(blank())

function add() {
  const attack = { ...draft.value, name: draft.value.name.trim() }
  if (!attack.name) return
  store.update(props.character.id, (c) => c.attacks.push(attack))
  draft.value = blank()
}

// ---------- details of the selected attack ----------
const leaf = ref<InstanceType<typeof DetailLeaf> | null>(null)
const selectedIndex = ref(0)
const selected = computed(() => props.character.attacks[selectedIndex.value])
function select(index: number) {
  selectedIndex.value = index
  leaf.value?.show()
}
function remove(index: number) {
  // Keep the same attack selected, or the new last one when the selected last is removed.
  const last = props.character.attacks.length - 1
  if (index < selectedIndex.value || selectedIndex.value === last)
    selectedIndex.value = Math.max(0, selectedIndex.value - 1)
  store.update(props.character.id, (c) => c.attacks.splice(index, 1))
}
function setDetail(key: 'range' | 'notes', event: Event) {
  const index = selectedIndex.value
  store.update(props.character.id, (c) => {
    const attack = c.attacks[index]
    if (attack) attack[key] = (event.target as HTMLInputElement).value
  })
}
</script>

<template>
  <div
    class="lg:grid lg:h-full lg:gap-5"
    :class="{ 'lg:grid-cols-[minmax(0,1fr)_21rem]': selected }"
  >
    <div class="scroll-area flex flex-col gap-5 lg:min-h-0 lg:overflow-y-auto lg:pr-3">
      <h2 class="rubric">Attacks</h2>
      <p v-if="!character.attacks.length">
        No attacks yet. Add one below. Spells are in the Spells tab.
      </p>
      <ul v-else>
        <li
          v-for="(attack, i) in character.attacks"
          :key="i"
          class="row row-pick flex items-center gap-3 px-3 py-1.5"
          :class="{ 'row-on': i === selectedIndex }"
        >
          <button
            type="button"
            class="flex flex-1 flex-wrap items-baseline gap-x-5 text-left"
            :aria-pressed="i === selectedIndex"
            @click="select(i)"
          >
            <span class="min-w-32 flex-1 text-xl font-semibold">{{ attack.name }}</span>
            <span v-if="attack.bonus" class="font-medium">{{ attack.bonus }} to hit</span>
            <span class="font-medium italic">{{ attack.damage }}</span>
          </button>
          <button
            type="button"
            class="btn"
            :aria-label="`Remove ${attack.name}`"
            @click="remove(i)"
          >
            Remove
          </button>
        </li>
      </ul>

      <form class="flex flex-wrap gap-2" @submit.prevent="add">
        <input
          v-model="draft.name"
          class="field flex-[1_1_10rem]"
          required
          placeholder="Attack name"
          aria-label="Attack name"
        />
        <input
          v-model="draft.bonus"
          class="field flex-[1_1_4rem]"
          placeholder="+5"
          aria-label="Attack bonus"
        />
        <input
          v-model="draft.damage"
          class="field flex-[1_1_9rem]"
          placeholder="1d8+3 slashing"
          aria-label="Damage"
        />
        <button class="btn btn-seal">Add attack</button>
      </form>
    </div>

    <DetailLeaf v-if="selected" ref="leaf" :label="selected.name">
      <div :key="selectedIndex" class="flex flex-col gap-3 text-lg leading-snug">
        <h2 class="font-gothic text-3xl leading-none font-semibold gilt">{{ selected.name }}</h2>
        <dl class="figures">
          <div>
            <dt>To hit</dt>
            <dd>
              <button
                v-if="/^[+-]?\d+$/.test(selected.bonus)"
                type="button"
                class="btn"
                @click="rolls.check(`${selected.name}: to hit`, Number(selected.bonus))"
              >
                {{ selected.bonus }}
              </button>
              <template v-else>{{ selected.bonus || 'Not set' }}</template>
            </dd>
          </div>
          <div>
            <dt>Damage</dt>
            <dd>
              <button
                v-if="rollText(selected.damage)"
                type="button"
                class="btn"
                @click="rolls.dice(`${selected.name}: damage`, selected.damage)"
              >
                {{ selected.damage }}
              </button>
              <template v-else>{{ selected.damage || 'Not set' }}</template>
            </dd>
          </div>
        </dl>
        <label>
          <span class="font-semibold">Range</span>
          <input
            class="field mt-1"
            placeholder="5 ft, or 20/60 ft"
            :value="selected.range"
            @change="setDetail('range', $event)"
          />
        </label>
        <label>
          <span class="font-semibold">Your notes</span>
          <textarea
            class="field field-sizing-content mt-1 min-h-28"
            placeholder="Properties, special effects, ammunition"
            :value="selected.notes"
            @change="setDetail('notes', $event)"
          />
        </label>
      </div>
    </DetailLeaf>
  </div>
</template>
