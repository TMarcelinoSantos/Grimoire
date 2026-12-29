<script setup lang="ts">
import { computed, ref } from 'vue'
import { storeToRefs } from 'pinia'
import { dieImage } from '@/lib/art'
import { describeRoll } from '@/lib/describeRoll'
import { useRollStore } from '@/stores/rolls'

const store = useRollStore()
const { history } = storeToRefs(store)

const SIDES = [4, 6, 8, 10, 12, 20, 100]
const counts = ref<Record<number, number>>({})
const mod = ref<number | ''>(0)
const add = (sides: number, by: number) =>
  (counts.value[sides] = Math.min(20, Math.max(0, (counts.value[sides] ?? 0) + by)))
function clear() {
  counts.value = {}
  mod.value = 0
}

const expression = computed(() => {
  const dice = SIDES.filter((s) => counts.value[s]).map((s) => `${counts.value[s]}d${s}`)
  const flat = Math.trunc(Number(mod.value) || 0)
  return dice.length
    ? dice.join(' + ') + (flat ? ` ${flat < 0 ? '-' : '+'} ${Math.abs(flat)}` : '')
    : ''
})
</script>

<template>
  <div class="grid gap-5 lg:h-full lg:grid-cols-[minmax(0,1fr)_21rem]">
    <div class="scroll-area flex flex-col gap-5 lg:min-h-0 lg:overflow-y-auto lg:pr-3">
      <form
        class="flex flex-wrap items-center gap-3"
        @submit.prevent="store.dice(expression, expression)"
      >
        <label class="flex items-center gap-2 font-semibold">
          Modifier
          <input v-model.number="mod" type="number" class="field w-20 text-center" />
        </label>
        <p class="min-w-40 flex-1 text-2xl font-semibold" aria-live="polite">
          {{ expression || 'Choose at least one die' }}
        </p>
        <button type="button" class="btn" :disabled="!expression" @click="clear">Clear</button>
        <button class="btn btn-seal text-xl" :disabled="!expression">Roll</button>
      </form>

      <section>
        <h2 class="rubric mb-2">Pick your dice</h2>
        <div class="grid grid-cols-[repeat(auto-fill,minmax(5rem,1fr))] gap-3">
          <div v-for="sides in SIDES" :key="sides" class="text-center">
            <button
              type="button"
              class="die"
              :aria-label="`Add a d${sides}`"
              @click="add(sides, 1)"
            >
              <img :src="dieImage(sides === 100 ? 10 : sides)" alt="" class="mx-auto w-18 sm:w-24" />
              <span class="text-xl font-semibold">d{{ sides }}</span>
            </button>
            <div
              class="flex items-center justify-center gap-2"
              :class="{ invisible: !counts[sides] }"
            >
              <button
                type="button"
                class="btn px-2 py-0"
                :aria-label="`One less d${sides}`"
                @click="add(sides, -1)"
              >
                −
              </button>
              <span class="w-6 text-xl font-bold">{{ counts[sides] ?? 0 }}</span>
            </div>
          </div>
        </div>
      </section>

      <p class="italic">
        You can also roll from the sheet: select a skill, saving throw, ability or initiative, or
        the numbers of an attack or spell. After a d20 roll, you can add advantage or disadvantage.
      </p>
    </div>

    <aside
      class="leaf-lapis leaf-detail scroll-area p-4 lg:overflow-y-auto"
      aria-label="Roll history"
    >
      <div class="mb-2 flex items-center justify-between">
        <h2 class="font-gothic text-3xl font-semibold gilt">Rolls</h2>
        <button v-if="history.length" type="button" class="btn" @click="history = []">Clear</button>
      </div>
      <p v-if="!history.length">Your rolls appear here until you close the page.</p>
      <ul>
        <li
          v-for="roll in history"
          :key="roll.id"
          class="flex items-center gap-3 border-b border-[#96afe1]/30 py-1.5"
        >
          <span class="min-w-0 flex-1 leading-tight">
            <span class="block font-semibold">{{ roll.label }}</span>
            <span class="text-base opacity-85">{{ describeRoll(roll) }}</span>
          </span>
          <span class="text-3xl font-bold text-[#ffd96b]">{{ roll.total }}</span>
        </li>
      </ul>
    </aside>
  </div>
</template>

<style scoped>
.die {
  transition:
    transform 0.15s,
    filter 0.15s;
}
.die:hover {
  transform: translateY(-3px) rotate(-5deg);
  filter: brightness(1.2);
}
</style>
