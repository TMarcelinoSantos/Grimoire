<script setup lang="ts">
import RollHistory from '@/components/RollHistory.vue'
import { dieImage } from '@/lib/art'
import { SIDES, useDicePool } from '@/lib/dicePool'
import { useRollStore } from '@/stores/rolls'

const store = useRollStore()
const { counts, mod, expression, add, clear } = useDicePool()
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
              <img
                :src="dieImage(sides === 100 ? 10 : sides)"
                alt=""
                class="mx-auto w-18 sm:w-24"
              />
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
      <RollHistory />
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
