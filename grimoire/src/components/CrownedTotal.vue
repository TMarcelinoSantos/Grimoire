<script setup lang="ts">
import { computed } from 'vue'
import IvyGrowth from '@/components/IvyGrowth.vue'
import { isNatural20 } from '@/lib/dice'
import { curve, vine, type Paint } from '@/lib/ivy'
import type { Roll } from '@/stores/rolls'

/** The total of a roll; a natural 20 is crowned with a wreath of ivy. */
const { roll } = defineProps<{ roll: Roll }>()
const crowned = computed(() => isNatural20(roll.dice))

function wreath(w: number, h: number): Paint {
  const half = (side: 1 | -1) =>
    vine(
      curve(80, (t) => {
        const a = Math.PI / 2 + side * t * Math.PI
        const r = w * 0.43 + 2 * Math.sin(t * 20)
        return [w / 2 + r * Math.cos(a), h / 2 + r * Math.sin(a)]
      }),
      {
        size: 20,
        every: 13,
        flowers: [
          { at: 0.33, sprite: 'bluet' },
          { at: 0.68, sprite: 'rose' },
        ],
      },
    )
  const [left, right] = [half(1), half(-1)]
  const ends = vine(
    [
      [w / 2, h / 2 + w * 0.43],
      [w / 2, h / 2 - w * 0.43],
    ],
    {
      size: 23,
      every: Infinity,
      width: 0,
      flowers: [
        { at: 0, sprite: 'rose' },
        { at: 1, sprite: 'bluet' },
      ],
    },
  )
  return (g, grown) => {
    left(g, grown)
    right(g, grown)
    ends(g, grown)
  }
}
</script>

<template>
  <div v-if="crowned" class="relative my-2 w-fit">
    <p
      class="crowned grid size-32 place-items-center font-gothic text-6xl leading-none font-semibold gilt"
    >
      {{ roll.total }}
    </p>
    <IvyGrowth :key="roll.id" :build="wreath" :pad="[14, 14]" />
  </div>
  <p v-else class="font-gothic leading-none font-semibold gilt">{{ roll.total }}</p>
</template>

<style scoped>
@media (prefers-reduced-motion: no-preference) {
  .crowned {
    animation: strike 0.55s ease-out;
  }
}
@keyframes strike {
  from {
    transform: scale(0.2) rotate(-25deg);
  }
  60% {
    transform: scale(1.18);
  }
}
</style>
