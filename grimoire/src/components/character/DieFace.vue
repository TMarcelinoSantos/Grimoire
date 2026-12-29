<script setup lang="ts">
import { computed } from 'vue'
import { dieImage } from '@/lib/art'
import type { Die } from '@/lib/dice'

const props = defineProps<{ die: Die }>()

// Centre of the front face on each rendered die, in % from the left and top (taken from the 3D model).
const FACE: Record<number, [left: number, top: number]> = {
  4: [48, 52.1],
  6: [46.9, 53.4],
  8: [46.9, 53.3],
  10: [46.4, 58.6],
  12: [45.8, 54.5],
  20: [45.8, 54.5],
}
/** Odd sizes such as d100 borrow the ten-sided die. */
const shape = computed(() => (props.die.sides in FACE ? props.die.sides : 10))
const centre = computed(() => {
  const [left, top] = FACE[shape.value]!
  return { left: `${left}%`, top: `${top}%` }
})
</script>

<template>
  <!-- Grenze draws its figures 0.08em below the middle of the line, so the number is lifted by that much. -->
  <span
    class="relative inline-block aspect-square"
    :class="{ 'opacity-40 grayscale': die.dropped }"
  >
    <img :src="dieImage(shape)" alt="" class="size-full drop-shadow-[0_5px_5px_rgb(0_0_0/0.6)]" />
    <span
      class="absolute -translate-x-1/2 translate-y-[calc(-50%-0.08em)] leading-none font-bold text-[#fff0c0] [text-shadow:0_2px_3px_#000]"
      :style="centre"
      >{{ die.value }}</span
    >
  </span>
</template>
