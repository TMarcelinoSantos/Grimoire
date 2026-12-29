<script setup lang="ts">
import { ref } from 'vue'

defineProps<{ title: string; action: string }>()

const dialog = ref<HTMLDialogElement | null>(null)
let answer: (confirmed: boolean) => void = () => {}

/** Opens the popup and resolves to true only when the action button is pressed. */
function ask() {
  return new Promise<boolean>((resolve) => {
    answer = resolve
    dialog.value!.returnValue = ''
    dialog.value!.showModal()
  })
}
defineExpose({ ask })
</script>

<template>
  <dialog
    ref="dialog"
    closedby="any"
    aria-labelledby="confirm-title"
    class="m-auto w-[min(24rem,calc(100vw-2rem))] rounded-2xl border border-white/15 bg-zinc-900/95 text-white shadow-2xl shadow-black backdrop:bg-black/60 backdrop:backdrop-blur-sm"
    @close="answer(dialog?.returnValue === 'yes')"
  >
    <form method="dialog" class="p-6">
      <h2 id="confirm-title" class="text-lg font-medium">{{ title }}</h2>
      <p class="mt-2 text-sm text-white/70"><slot /></p>
      <div class="mt-6 flex justify-end gap-2">
        <button class="chip" value="no">Cancel</button>
        <button class="chip chip-on" value="yes">{{ action }}</button>
      </div>
    </form>
  </dialog>
</template>
