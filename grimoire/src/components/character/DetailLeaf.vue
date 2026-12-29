<script setup lang="ts">
import { onBeforeUnmount, ref } from 'vue'

defineProps<{ label: string }>()

// Narrow screens have no room beside the list, so there the leaf opens as a popup.
const query = window.matchMedia('(width >= 64rem)')
const wide = ref(query.matches)
const update = () => (wide.value = query.matches)
query.addEventListener('change', update)
onBeforeUnmount(() => query.removeEventListener('change', update))

const dialog = ref<HTMLDialogElement | null>(null)
defineExpose({ show: () => dialog.value?.showModal() })
</script>

<template>
  <aside
    v-if="wide"
    :aria-label="label"
    class="leaf-lapis leaf-detail scroll-area overflow-y-auto p-4"
  >
    <slot />
  </aside>
  <dialog
    v-else
    ref="dialog"
    closedby="any"
    :aria-label="label"
    class="codex fixed inset-0 m-auto h-fit w-[min(28rem,calc(100vw-1.5rem))] overflow-visible backdrop:bg-black/75"
  >
    <div class="leaf-lapis scroll-area max-h-[70dvh] overflow-y-auto p-4">
      <slot />
      <form method="dialog" class="mt-4 text-right"><button class="btn">Close</button></form>
    </div>
  </dialog>
</template>
