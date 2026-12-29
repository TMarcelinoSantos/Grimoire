<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import CrownedTotal from '@/components/CrownedTotal.vue'
import RollHistory from '@/components/RollHistory.vue'
import { dieImage } from '@/lib/art'
import { describeRoll } from '@/lib/describeRoll'
import type { DieKind } from '@/lib/dice3d/shape'
import { SIDES, useDicePool } from '@/lib/dicePool'
import { useRollStore, type Roll } from '@/stores/rolls'

/** As many dice as fit on the table; a d100 takes two. */
const MAX = 20

const store = useRollStore()
const { counts, mod, flat, picked, expression, add, clear } = useDicePool()
add(20, 1)
const kinds = computed(() =>
  picked.value.flatMap((s): DieKind[] => (s === 100 ? ['tens', 'ones'] : [s as DieKind])),
)
const full = (sides: number) => kinds.value.length + (sides === 100 ? 2 : 1) > MAX

// ---------- the table ----------
const canvas = ref<HTMLCanvasElement | null>(null)
const status = ref<'loading' | 'ready' | 'rolling' | 'failed'>('loading')
const result = ref<Roll>()
let table: Awaited<ReturnType<typeof import('@/lib/dice3d/table').createDiceTable>> | undefined
let closed = false

onMounted(async () => {
  try {
    const { createDiceTable } = await import('@/lib/dice3d/table')
    const created = await createDiceTable(canvas.value!)
    if (closed) return created.dispose()
    table = created
    table.place(kinds.value)
    status.value = 'ready'
  } catch (error) {
    console.error(error)
    status.value = 'failed'
  }
})
onBeforeUnmount(() => {
  closed = true
  table?.dispose()
})
watch(kinds, (now) => {
  result.value = undefined
  table?.place(now)
})

async function roll() {
  if (!expression.value || status.value === 'loading' || status.value === 'rolling') return
  const label = expression.value
  if (!table) store.dice(label, label)
  else {
    result.value = undefined
    status.value = 'rolling'
    const [sides, bonus] = [picked.value, flat.value]
    const values = await table.roll(kinds.value)
    status.value = 'ready'
    let next = 0
    const dice = sides.map((s) => ({
      sides: s,
      // 00 and 0 together are a hundred.
      value: s === 100 ? values[next++]! + values[next++]! || 100 : values[next++]!,
    }))
    store.thrown(label, dice, bonus)
  }
  result.value = store.history[0]
}
</script>

<template>
  <!-- On large screens the page is exactly one screen tall; only the list of rolls scrolls. -->
  <section
    class="mx-auto flex w-full max-w-[98rem] flex-col px-2 pt-16 pb-3.5 sm:px-6 lg:h-[calc(max(100dvh,900px)-3rem)]"
  >
    <h1 class="sr-only">Dice</h1>
    <form class="codex codex-crowned flex flex-col lg:min-h-0 lg:flex-1" @submit.prevent="roll">
      <div
        class="arcade scroll-area flex shrink-0 overflow-x-auto"
        role="group"
        aria-label="Add dice"
      >
        <button
          v-for="sides in SIDES"
          :key="sides"
          type="button"
          class="niche niche-wide"
          :class="{ 'niche-on': counts[sides] }"
          :disabled="status === 'rolling' || full(sides)"
          :aria-label="`Add a d${sides}`"
          @click="add(sides, 1)"
        >
          <span><img :src="dieImage(sides === 100 ? 10 : sides)" alt="" /></span>
          <span>d{{ sides }}</span>
        </button>
      </div>

      <div
        class="band z-10 flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3 max-sm:gap-x-2 max-sm:px-2"
      >
        <div class="flex min-h-10 min-w-0 flex-1 flex-wrap items-center gap-2 max-sm:min-w-full">
          <template v-for="sides in SIDES" :key="sides">
            <button
              v-if="counts[sides]"
              type="button"
              class="btn text-xl"
              :disabled="status === 'rolling'"
              :aria-label="`${counts[sides]}d${sides}, remove one`"
              title="Remove one"
              @click="add(sides, -1)"
            >
              {{ counts[sides] }}d{{ sides }} <span aria-hidden="true">−</span>
            </button>
          </template>
          <p v-if="!expression" class="text-lg">Choose dice from the arches above</p>
        </div>
        <label class="flex items-center gap-2 text-lg font-semibold">
          Modifier
          <input
            v-model.number="mod"
            type="number"
            class="field w-20 text-center max-sm:w-16"
            :disabled="status === 'rolling'"
          />
        </label>
        <button
          type="button"
          class="btn"
          :disabled="!expression || status === 'rolling'"
          @click="clear"
        >
          Clear
        </button>
        <button
          class="btn btn-seal px-8 text-2xl max-sm:ml-auto max-sm:px-5"
          :disabled="!expression || status === 'loading' || status === 'rolling'"
        >
          Roll
        </button>
      </div>

      <div class="flex flex-col lg:min-h-0 lg:flex-1 lg:flex-row">
        <div class="table relative h-[37dvh] min-h-64 min-w-0 lg:h-auto lg:flex-1">
          <canvas
            ref="canvas"
            class="absolute inset-0 size-full"
            :class="{ invisible: status === 'loading' || status === 'failed' }"
            role="img"
            aria-label="Dice tray"
          />
          <p
            v-if="status === 'loading' || status === 'failed'"
            class="absolute inset-0 grid place-items-center p-6 text-center text-xl text-vellum"
          >
            {{
              status === 'loading'
                ? 'Setting the table…'
                : 'This browser cannot show the 3D table. Roll still works, with numbers only.'
            }}
          </p>
        </div>

        <aside
          class="leaf-lapis leaf-detail flex flex-col p-4 lg:w-[21rem] lg:shrink-0"
          aria-label="Results"
        >
          <div class="mb-3 min-h-34 border-b border-[#96afe1]/30 pb-3 text-center" role="status">
            <template v-if="result">
              <p class="text-lg leading-tight font-semibold">{{ result.label }}</p>
              <CrownedTotal :roll="result" class="mx-auto text-7xl" />
              <p
                v-if="result.dice.length > 1 || result.mod"
                class="mt-1 text-lg leading-tight break-words"
              >
                {{ describeRoll(result) }}
              </p>
            </template>
            <p v-else class="grid min-h-28 place-items-center text-xl italic">
              {{ status === 'rolling' ? 'The dice are rolling…' : 'Press Roll to throw the dice' }}
            </p>
          </div>
          <div class="scroll-area overflow-y-auto max-lg:max-h-80 lg:min-h-0 lg:flex-1">
            <RollHistory />
          </div>
        </aside>
      </div>
    </form>
  </section>
</template>

<style scoped>
.table {
  background: #1b0d05;
}
/* The frame throws its shadow over the tray */
.table::after {
  content: '';
  position: absolute;
  inset: 0;
  pointer-events: none;
  box-shadow: inset 0 0 26px rgb(0 0 0 / 0.75);
}
.niche:disabled {
  cursor: not-allowed;
}
</style>
