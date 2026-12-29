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
    class="codex fixed inset-0 m-auto h-fit w-[min(26rem,calc(100vw-3rem))] overflow-visible text-ink backdrop:bg-black/75"
    @close="answer(dialog?.returnValue === 'yes')"
  >
    <form method="dialog" class="parchment px-6 py-5">
      <h2 id="confirm-title" class="rubric">{{ title }}</h2>
      <p class="mt-2 text-lg leading-snug"><slot /></p>
      <div class="mt-5 flex justify-end gap-3">
        <button class="btn" value="no">Cancel</button>
        <button class="btn btn-seal" value="yes">{{ action }}</button>
      </div>
    </form>
  </dialog>
</template>
