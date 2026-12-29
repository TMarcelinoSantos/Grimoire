<script setup lang="ts" generic="K extends 'featureList' | 'companions' | 'journal' | 'people'">
import { computed, nextTick, ref, toRaw } from 'vue'
import DetailLeaf from '@/components/character/DetailLeaf.vue'
import type { Character } from '@/data/characters'
import { fieldValue } from '@/lib/form'
import { useCharacterStore } from '@/stores/characters'

type Entry = Character[K][number]

/** A list of named entries with a blue leaf that shows and edits the selected one. */
const props = defineProps<{
  character: Character
  field: K
  title: string
  /** What one entry is called, as in "Companion name". */
  noun: string
  empty: string
  create: (name: string) => Entry
  newestFirst?: boolean
}>()
defineSlots<{
  summary?(slot: { item: Entry }): unknown
  after?(): unknown
  detail(slot: { item: Entry; edit: (change: (entry: Entry) => void) => void }): unknown
}>()

const store = useCharacterStore()
const list = computed(() => props.character[props.field] as Entry[])
const change = (apply: (list: Entry[]) => void) =>
  store.update(props.character.id, (c) => apply(c[props.field] as Entry[]))

const leaf = ref<InstanceType<typeof DetailLeaf> | null>(null)
const index = ref(0)
const selected = computed(() => list.value[index.value])
function select(i: number) {
  index.value = i
  leaf.value?.show()
}

function edit(apply: (entry: Entry) => void) {
  const i = index.value
  change((entries) => {
    const entry = entries[i]
    if (entry) apply(entry)
  })
}
function rename(event: Event) {
  const name = fieldValue(event).replace(/\s+/g, ' ').trim()
  if (name) edit((entry) => (entry.name = name))
}

const draft = ref('')
async function add() {
  const name = draft.value.trim()
  if (!name) return
  change((entries) => {
    if (props.newestFirst) entries.unshift(props.create(name))
    else entries.push(props.create(name))
    index.value = props.newestFirst ? 0 : entries.length - 1
  })
  draft.value = ''
  await nextTick() // the leaf of a first entry does not exist until the list has updated
  leaf.value?.show()
}

const removed = ref<{ item: Entry; index: number } | null>(null)
function remove(i: number) {
  removed.value = { item: structuredClone(toRaw(list.value[i]!)), index: i }
  const last = list.value.length - 1
  change((entries) => entries.splice(i, 1))
  if (i < index.value || index.value === last) index.value = Math.max(0, index.value - 1)
}
function undo() {
  if (!removed.value) return
  const { item, index: i } = removed.value
  change((entries) => entries.splice(i, 0, structuredClone(toRaw(item) as Entry)))
  index.value = i
  removed.value = null
}
</script>

<template>
  <div
    class="lg:grid lg:h-full lg:gap-5"
    :class="{ 'lg:grid-cols-[minmax(0,1fr)_21rem]': selected }"
  >
    <div class="scroll-area flex flex-col gap-4 lg:min-h-0 lg:overflow-y-auto lg:pr-3">
      <h2 class="rubric">{{ title }}</h2>
      <form class="flex flex-wrap gap-2" @submit.prevent="add">
        <input
          v-model="draft"
          class="field flex-[1_1_12rem]"
          required
          :placeholder="`${noun} name`"
          :aria-label="`${noun} name`"
        />
        <button class="btn btn-seal">Add</button>
      </form>

      <p
        v-if="removed"
        class="row-on flex items-center justify-between gap-3 px-5 py-2 font-semibold"
        role="status"
      >
        {{ removed.item.name }} removed
        <button type="button" class="btn" @click="undo">Undo</button>
      </p>

      <p v-if="!list.length">{{ empty }}</p>
      <ul v-else>
        <li
          v-for="(item, i) in list"
          :key="i"
          class="row row-pick flex min-h-12 items-center gap-3 px-3 py-1"
          :class="{ 'row-on': i === index }"
        >
          <button
            type="button"
            class="flex flex-1 flex-wrap items-center gap-x-4 self-stretch text-left"
            :aria-pressed="i === index"
            @click="select(i)"
          >
            <span class="min-w-32 flex-1 text-xl leading-tight font-semibold">{{ item.name }}</span>
            <span class="font-medium italic"><slot name="summary" :item="item" /></span>
          </button>
          <button
            type="button"
            class="px-1 text-xl opacity-70 hover:text-madder hover:opacity-100"
            :aria-label="`Remove ${item.name}`"
            @click="remove(i)"
          >
            ✕
          </button>
        </li>
      </ul>
      <slot name="after" />
    </div>

    <DetailLeaf v-if="selected" ref="leaf" :label="selected.name">
      <div :key="index" class="flex flex-col gap-3 text-lg leading-snug">
        <!-- A textarea, so a long name wraps instead of being cut off -->
        <textarea
          rows="1"
          class="field field-sizing-content resize-none font-gothic text-2xl leading-tight font-semibold gilt"
          :aria-label="`${noun} name`"
          :value="selected.name"
          @change="rename"
        />
        <slot name="detail" :item="selected" :edit="edit" />
      </div>
    </DetailLeaf>
  </div>
</template>
