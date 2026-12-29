<script setup lang="ts">
import { nextTick, onBeforeUnmount, ref } from 'vue'
import IvyGrowth from '@/components/IvyGrowth.vue'
import { curve, vine } from '@/lib/ivy'

/** A small page where a branch grows while a sheet is read; its last flower opens at the end. */
const MS = 2000
const text = ref('')
const to = ref(0)
const box = ref<HTMLElement | null>(null)
let timer = 0
let opened = 0

async function open(message: string) {
  clearTimeout(timer)
  close()
  text.value = message
  to.value = 0.8
  opened = performance.now()
  await nextTick()
  box.value?.showPopover()
}
/** Shows the message once the last flower is open, which is when it resolves. */
function finish(message: string) {
  to.value = 1
  return new Promise<void>((resolve) => {
    const rest = Math.max(500, MS - (performance.now() - opened))
    timer = window.setTimeout(() => {
      text.value = message
      timer = window.setTimeout(close, 1800)
      resolve()
    }, rest)
  })
}
function close() {
  text.value = ''
  box.value?.hidePopover()
}
onBeforeUnmount(() => clearTimeout(timer))
defineExpose({ open, finish, close })

const branch = (w: number, h: number) =>
  vine(
    curve(80, (t) => [w * t, h / 2 + 8 * Math.sin(t * 10)]),
    {
      size: 23,
      every: 23,
      curls: [
        { at: 0.15, side: -1, radius: 24, sprite: 'rose' },
        { at: 0.42, side: 1, radius: 24, sprite: 'bluet' },
        { at: 0.68, side: -1, radius: 24, sprite: 'rose' },
      ],
      flowers: [{ at: 1, sprite: 'rose' }],
    },
  )
</script>

<template>
  <div
    ref="box"
    popover="manual"
    class="codex pointer-events-none fixed inset-0 m-auto h-fit w-[min(28rem,calc(100vw-3rem))] overflow-visible"
  >
    <div v-if="text" class="parchment px-10 pt-5 pb-6">
      <p class="text-center text-2xl leading-tight font-semibold break-words" role="status">
        {{ text }}
      </p>
      <div class="mt-3 h-24" />
      <IvyGrowth :build="branch" :to="to" :ms="MS" />
    </div>
  </div>
</template>
