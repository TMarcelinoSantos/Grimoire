<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { animate, isStill, ready, type Fall, type Paint } from '@/lib/ivy'

/**
 * Ivy drawn over the element just before it. Both need the same positioned ancestor.
 * It grows up to `to` (1 is fully grown); when `to` goes down, the leaves it loses fall.
 */
const props = withDefaults(
  defineProps<{
    /** Makes the ivy for an element of this size; 0,0 is its top left corner. */
    build: (width: number, height: number) => Paint
    to?: number
    /** How long it takes to grow from 0 to 1. */
    ms?: number
    /** Room for the ivy outside the element, sideways and up and down. */
    pad?: [x: number, y: number]
  }>(),
  { to: 1, ms: 1600, pad: () => [24, 24] },
)

const canvas = ref<HTMLCanvasElement | null>(null)
let paint: Paint | undefined
let grown = 0
let stop = () => {}

function draw(fall?: Fall) {
  const g = canvas.value?.getContext('2d')
  if (!g || !paint || !ready.value) return
  const [x, y] = props.pad
  g.setTransform(1, 0, 0, 1, 0, 0)
  g.clearRect(0, 0, g.canvas.width, g.canvas.height)
  g.setTransform(
    devicePixelRatio,
    0,
    0,
    devicePixelRatio,
    x * devicePixelRatio,
    y * devicePixelRatio,
  )
  paint(g, grown, fall)
}

function fit() {
  const el = canvas.value
  const target = el?.previousElementSibling
  if (!el || !(target instanceof HTMLElement) || !target.offsetWidth) return
  const [x, y] = props.pad
  const [w, h] = [target.offsetWidth, target.offsetHeight]
  el.style.left = `${target.offsetLeft - x}px`
  el.style.top = `${target.offsetTop - y}px`
  el.style.width = `${w + 2 * x}px`
  el.style.height = `${h + 2 * y}px`
  el.width = Math.round((w + 2 * x) * devicePixelRatio)
  el.height = Math.round((h + 2 * y) * devicePixelRatio)
  const first = !paint
  paint = props.build(w, h)
  draw()
  // In a closed popup there is nothing to measure until it opens
  if (first) play()
}

function play() {
  if (!paint || !ready.value) return
  stop()
  const [from, to] = [grown, props.to]
  if (from === to || isStill()) {
    grown = to
    return draw()
  }
  const shrinks = to < from
  stop = animate(shrinks ? 1100 : Math.max(500, props.ms * (to - from)), (t) => {
    grown = from + (to - from) * Math.min(1, shrinks ? t * 2 : t)
    draw(shrinks && t < 1 ? { from, to, progress: t } : undefined)
  })
}

const observer = new ResizeObserver(fit)
onMounted(() => {
  const target = canvas.value!.previousElementSibling!
  observer.observe(target)
  // Moves the target without changing its size
  if (canvas.value!.offsetParent) observer.observe(canvas.value!.offsetParent)
  fit()
})
watch([() => props.to, ready], play)
onBeforeUnmount(() => {
  stop()
  observer.disconnect()
})
</script>

<template>
  <canvas ref="canvas" class="pointer-events-none absolute z-10 max-w-none" aria-hidden="true" />
</template>
