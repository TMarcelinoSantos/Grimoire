<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { storeToRefs } from 'pinia'
import CrownedTotal from '@/components/CrownedTotal.vue'
import DieFace from '@/components/character/DieFace.vue'
import { useRollStore } from '@/stores/rolls'
import { describeRoll } from '@/lib/describeRoll'

const store = useRollStore()
const { history } = storeToRefs(store)
const roll = computed(() => history.value[0])
/** The natural d20 that counted, for 20s and 1s. */
const natural = computed(() =>
  roll.value?.check ? roll.value.dice.find((d) => !d.dropped)?.value : undefined,
)

const box = ref<HTMLElement | null>(null)
let timer = 0
const hide = () => box.value?.hidePopover()
// A popover sits above everything, even an open details popup; reopening it brings it back to the front.
watch(
  () => roll.value?.id,
  (id) => {
    clearTimeout(timer)
    hide()
    if (id === undefined) return
    box.value?.showPopover()
    timer = window.setTimeout(hide, 9000)
  },
  { flush: 'post' },
)
onBeforeUnmount(() => clearTimeout(timer))
</script>

<template>
  <div
    ref="box"
    popover="manual"
    class="leaf-lapis leaf-detail roll fixed inset-auto bottom-4 left-1/2 m-0 w-[min(30rem,calc(100vw-1.5rem))] -translate-x-1/2 px-4 py-3"
    :class="{ crit: natural === 20, fumble: natural === 1 }"
  >
    <div v-if="roll" :key="roll.id" class="flex items-center gap-4">
      <div class="flex max-w-44 shrink-0 flex-wrap justify-center">
        <DieFace
          v-for="(die, i) in roll.dice.slice(0, 12)"
          :key="i"
          :die="die"
          class="tumble"
          :class="
            roll.dice.length > 6
              ? 'w-11 text-base'
              : roll.dice.length > 2
                ? 'w-14 text-lg'
                : roll.dice.length > 1
                  ? 'w-20 text-2xl max-sm:w-16'
                  : 'w-28 text-4xl'
          "
        />
      </div>
      <div class="min-w-0 flex-1" role="status">
        <p class="text-lg leading-tight font-semibold">{{ roll.label }}</p>
        <CrownedTotal :roll="roll" class="text-6xl" />
        <p class="leading-tight">{{ describeRoll(roll) }}</p>
        <p v-if="natural === 20" class="font-semibold text-[#ffd96b]">Natural 20!</p>
        <p v-if="natural === 1" class="font-semibold text-[#ff9c8c]">Natural 1</p>
        <div v-if="roll.check && !roll.mode" class="mt-1.5 flex flex-wrap gap-1.5">
          <button type="button" class="btn" @click="store.secondDie('Advantage')">Advantage</button>
          <button type="button" class="btn" @click="store.secondDie('Disadvantage')">
            Disadvantage
          </button>
        </div>
      </div>
      <button
        type="button"
        class="self-start text-xl opacity-80 hover:opacity-100"
        aria-label="Close the roll"
        @click="hide"
      >
        ✕
      </button>
    </div>
  </div>
</template>

<style scoped>
.roll {
  color: var(--color-vellum);
  filter: drop-shadow(0 12px 22px #000);
}
.tumble {
  animation: tumble 0.75s cubic-bezier(0.2, 0.8, 0.3, 1.1) backwards;
}
.crit .tumble {
  filter: drop-shadow(0 0 14px #ffcf4a);
}
.fumble .tumble {
  filter: brightness(0.6);
}
@keyframes tumble {
  from {
    opacity: 0;
    transform: translateY(-5rem) rotate(-540deg) scale(0.5);
  }
  70% {
    transform: translateY(0) rotate(14deg) scale(1.1);
  }
}
@media (prefers-reduced-motion: reduce) {
  .tumble {
    animation: none;
  }
}
</style>
