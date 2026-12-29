<script setup lang="ts">
import { nextTick, ref } from 'vue'
import type { Character } from '@/data/characters'
import { readPicture } from '@/lib/picture'
import { useCharacterStore } from '@/stores/characters'

defineOptions({ inheritAttrs: false })
const props = defineProps<{ character: Character }>()
const store = useCharacterStore()

const dialog = ref<HTMLDialogElement | null>(null)
const fileInput = ref<HTMLInputElement | null>(null)
const error = ref('')

/** With no picture yet, one click goes straight to choosing the file. */
function open() {
  error.value = ''
  if (props.character.picture) dialog.value?.showModal()
  else fileInput.value?.click()
}

async function setPicture(id: string, picture?: string) {
  await store.update(id, (c) => (c.picture = picture))
  error.value = store.saveError
}

async function onFile(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  input.value = '' // lets the same file be picked again
  if (!file) return
  const { id } = props.character
  error.value = ''
  try {
    await setPicture(id, await readPicture(file))
  } catch (e) {
    error.value = e instanceof Error ? e.message : 'Could not add this picture.'
  }
  await nextTick()
  if (error.value && !dialog.value?.open) dialog.value?.showModal()
}

async function remove() {
  await setPicture(props.character.id)
  if (!error.value) dialog.value?.close()
}
</script>

<template>
  <button
    type="button"
    v-bind="$attrs"
    :aria-label="character.picture ? `Picture of ${character.name}` : `Add a picture of ${character.name}`"
    @click="open"
  >
    <slot />
  </button>
  <input ref="fileInput" type="file" accept="image/*" class="hidden" @change="onFile" />
  <dialog
    ref="dialog"
    closedby="any"
    aria-labelledby="picture-title"
    class="codex fixed inset-0 m-auto h-fit w-fit max-w-[calc(100vw-3rem)] min-w-[min(26rem,calc(100vw-3rem))] overflow-visible text-ink backdrop:bg-black/75"
  >
    <form method="dialog" class="parchment px-6 py-5">
      <h2 id="picture-title" class="rubric">{{ character.name }}</h2>
      <img
        v-if="character.picture"
        :src="character.picture"
        :alt="character.name"
        class="mx-auto mt-3 max-h-[60vh] shadow-[0_4px_12px_rgb(0_0_0/0.6)]"
      />
      <p v-if="error" class="mt-3 text-lg leading-snug text-madder" role="alert">{{ error }}</p>
      <div class="mt-5 flex flex-wrap justify-end gap-3">
        <button v-if="character.picture" type="button" class="btn mr-auto" @click="remove">Remove picture</button>
        <button class="btn">Close</button>
        <button type="button" class="btn btn-seal" @click="fileInput?.click()">
          {{ character.picture ? 'Change picture' : 'Choose picture' }}
        </button>
      </div>
    </form>
  </dialog>
</template>
