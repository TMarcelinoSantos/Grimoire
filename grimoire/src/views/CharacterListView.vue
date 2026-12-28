<script setup lang="ts">
import { computed, ref } from 'vue'
import ChromaGrid, { type ChromaItem } from '@/components/ChromaGrid/ChromaGrid.vue'
import SpecularButton from '@/components/SpecularButton/SpecularButton.vue'

// ---------- data ----------
import { storeToRefs } from 'pinia'
import { ABILITY_KEYS, type Character, type CharacterClass } from '@/data/characters'
import { parseSheet } from '@/lib/parseSheet'
import { readPdfFields } from '@/lib/readPdf'
import { useCharacterStore } from '@/stores/characters'

const store = useCharacterStore()
const { characters } = storeToRefs(store)

const specular = {
  radius: 18,
  tint: '#ffffff',
  tintOpacity: 0.04,
  textColor: '#f5f5f5',
  lineColor: '#ffffff',
  baseColor: '#525252',
  intensity: 1,
  idleIntensity: 0.35,
  shineSize: 10,
  shineFade: 34,
  thickness: 1.2,
  glow: 1,
  followMouse: true,
  proximity: 250,
  autoAnimate: false,
  speed: 0.35,
  blur: 0,
}

// ---------- search and class filter ----------
const query = ref('')
const classFilter = ref<CharacterClass | ''>('')

const classCounts = computed(() => {
  const counts = new Map<CharacterClass, number>()
  for (const c of characters.value) counts.set(c.cls, (counts.get(c.cls) ?? 0) + 1)
  return [...counts].sort(([a], [b]) => a.localeCompare(b))
})

const filtered = computed(() => {
  const q = query.value.trim().toLowerCase()
  return characters.value.filter(
    (c) =>
      (!classFilter.value || c.cls === classFilter.value) &&
      (!q || `${c.name} ${c.race} ${c.cls}`.toLowerCase().includes(q)),
  )
})

const items = computed<ChromaItem[]>(() =>
  filtered.value.map((c) => ({
    image: c.portrait,
    title: c.name,
    subtitle: `Level ${c.level} ${c.cls} · ${c.hp.cur}/${c.hp.max} HP`,
    accent: c.accent,
    alt: `${c.name}, ${c.cls}`,
  })),
)

function clearFilters() {
  query.value = ''
  classFilter.value = ''
}

// ---------- selection and preview ----------
const selectedId = ref(characters.value[0]?.id ?? '')
const selected = computed<Character | undefined>(() => characters.value.find((c) => c.id === selectedId.value))
const selectedIndex = computed(() => filtered.value.findIndex((c) => c.id === selectedId.value))

function onSelect(_item: ChromaItem, index: number) {
  const c = filtered.value[index]
  if (c) selectedId.value = c.id
}

const mod = (score: number) => Math.floor((score - 10) / 2)
const fmt = (n: number) => (n >= 0 ? `+${n}` : `${n}`)

// ---------- buttons ----------
const fileInput = ref<HTMLInputElement | null>(null)
const status = ref('')

store
  .load()
  .then(() => (selectedId.value ||= characters.value[0]?.id ?? ''))
  .catch(() => (status.value = 'Could not load your saved characters.'))

async function onFile(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  input.value = '' // lets the same file be picked again
  if (!file) return
  status.value = `Reading “${file.name}”…`
  try {
    const character = parseSheet(await readPdfFields(file))
    await store.save(character)
    clearFilters()
    selectedId.value = character.id
    status.value = `${character.name} imported.`
  } catch (error) {
    status.value = error instanceof Error ? error.message : 'Could not import this sheet.'
  }
}

// shortcut: there is no sheet page yet; point this at the sheet route once it exists.
const sheetStatus = ref('')
function openSheet() {
  sheetStatus.value = 'Character sheets are coming soon.'
}
</script>

<template>
  <!-- Background and nav come from App.vue -->
  <section class="mx-auto flex w-full max-w-7xl flex-col px-6 pt-32 pb-16 lg:h-[max(100vh,56rem)] lg:pb-8">
    <!-- Glass frame: lets the light streaks show through, blurred, behind the content. -->
    <div
      class="flex flex-col gap-8 rounded-3xl border border-white/10 bg-white/[0.04] p-8 shadow-2xl shadow-black/50 backdrop-blur-md lg:min-h-0 lg:flex-1"
    >
      <header class="flex flex-wrap items-end justify-between gap-6">
        <div>
          <h1 class="text-4xl font-medium tracking-tight">My Characters</h1>
          <p class="mt-2 text-sm text-white/55">
            <template v-if="filtered.length === characters.length">{{ characters.length }} adventurers</template>
            <template v-else>Showing {{ filtered.length }} of {{ characters.length }} adventurers</template>
          </p>
        </div>

        <div class="flex flex-col items-end gap-2">
          <SpecularButton size="lg" v-bind="specular" @click="fileInput?.click()">Import PDF sheet</SpecularButton>
          <input ref="fileInput" type="file" accept=".pdf,application/pdf" class="hidden" @change="onFile" />
          <p v-if="status" class="text-xs text-white/60" role="status">{{ status }}</p>
        </div>
      </header>

      <!-- Search and class filters -->
      <div class="flex flex-col gap-3">
        <label class="relative block">
          <span class="sr-only">Search characters</span>
          <svg
            class="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-white/45"
            viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"
          >
            <circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" />
          </svg>
          <input
            v-model="query"
            type="search"
            placeholder="Search by name, race or class"
            class="h-11 w-full rounded-full border border-white/15 bg-white/[0.05] pr-4 pl-11 text-sm text-white placeholder:text-white/40 focus:border-white/40 focus:outline-none"
          />
        </label>

        <div class="flex flex-wrap gap-2" role="group" aria-label="Filter by class">
          <button
            type="button"
            :aria-pressed="classFilter === ''"
            class="chip"
            :class="{ 'chip-on': classFilter === '' }"
            @click="classFilter = ''"
          >
            All <span class="opacity-60">{{ characters.length }}</span>
          </button>
          <button
            v-for="[cls, count] in classCounts"
            :key="cls"
            type="button"
            :aria-pressed="classFilter === cls"
            class="chip"
            :class="{ 'chip-on': classFilter === cls }"
            @click="classFilter = classFilter === cls ? '' : cls"
          >
            {{ cls }} <span class="opacity-60">{{ count }}</span>
          </button>
        </div>
      </div>

      <div class="grid gap-8 lg:min-h-0 lg:flex-1 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <!-- Grid: the only scrolling area. p-1 keeps the card glow from being clipped. -->
        <div class="scroll-area -m-1 p-1 lg:min-h-0 lg:overflow-y-auto lg:pr-3">
        <ChromaGrid
          v-if="filtered.length"
          :items="items"
          :selected-index="selectedIndex"
          :columns="3"
          :radius="260"
          reveal="card"
          :min-card-width="200"
          :gap="16"
          aspect-ratio="3 / 2"
          :card-radius="22"
          :show-info="true"
          :frame="false"
          :softness="0.6"
          :damping="0.45"
          :fade-out="0.6"
          :grayscale="1"
          :dim="0.12"
          :glow="0.5"
          :border-glow="1"
          @select="onSelect"
        />
        <div
          v-else
          class="flex flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-white/15 py-20 text-center"
        >
          <template v-if="characters.length">
            <p class="text-lg font-medium">No adventurers match</p>
            <p class="text-sm text-white/55">Try another name, or clear the filters.</p>
            <button type="button" class="chip" @click="clearFilters">Clear filters</button>
          </template>
          <template v-else>
            <p class="text-lg font-medium">No adventurers yet</p>
            <p class="text-sm text-white/55">Import a PDF sheet to add your first one.</p>
          </template>
        </div>
        </div>

        <!-- Preview panel -->
        <aside
          v-if="selected"
          class="self-start rounded-2xl border border-white/10 bg-white/[0.04] p-4 lg:flex lg:h-full lg:flex-col lg:self-stretch"
          aria-live="polite"
        >
          <!-- The panel fills its row; the portrait takes any spare height and never drops below 7rem. -->
          <Transition name="preview" mode="out-in">
            <div :key="selected.id" class="flex flex-col gap-3 lg:min-h-0 lg:flex-1">
              <!-- The image is absolutely positioned so its natural size never stretches the row. -->
              <div class="relative aspect-[5/2] w-full lg:aspect-auto lg:min-h-28 lg:flex-1">
                <img
                  :src="selected.portrait"
                  :alt="`${selected.name}, ${selected.cls}`"
                  class="absolute inset-0 h-full w-full rounded-xl object-cover"
                  :style="{ boxShadow: `0 0 0 1px ${selected.accent}55, 0 10px 30px -10px ${selected.accent}66` }"
                />
              </div>

              <div>
                <h2 class="text-lg leading-tight font-medium">{{ selected.name }}</h2>
                <p class="text-xs text-white/55">
                  Level {{ selected.level }} {{ selected.race }} {{ selected.cls }}
                </p>
              </div>

              <div>
                <div class="mb-1 flex justify-between text-xs">
                  <span class="text-white/55">Hit points</span>
                  <span>{{ selected.hp.cur }} / {{ selected.hp.max }}</span>
                </div>
                <div class="h-1.5 overflow-hidden rounded-full bg-white/10">
                  <div
                    class="h-full rounded-full transition-[width] duration-500"
                    :style="{ width: `${(selected.hp.cur / selected.hp.max) * 100}%`, background: selected.accent }"
                  />
                </div>
              </div>

              <div class="grid grid-cols-3 gap-2 text-center">
                <div class="tile"><span class="tile-label">AC</span><span class="tile-value">{{ selected.ac }}</span></div>
                <div class="tile"><span class="tile-label">Speed</span><span class="tile-value">{{ selected.speed }}</span></div>
                <div class="tile"><span class="tile-label">Init</span><span class="tile-value">{{ fmt(mod(selected.abilities.dex)) }}</span></div>
              </div>

              <div class="grid grid-cols-6 gap-1.5 text-center">
                <div v-for="key in ABILITY_KEYS" :key="key" class="tile">
                  <span class="tile-label uppercase">{{ key }}</span>
                  <span class="tile-value">{{ fmt(mod(selected.abilities[key])) }}</span>
                  <span class="text-[10px] text-white/45">{{ selected.abilities[key] }}</span>
                </div>
              </div>

              <p class="text-xs text-white/55">
                Signature feature: <span class="text-white">{{ selected.feature }}</span>
              </p>

              <SpecularButton size="md" v-bind="specular" class="w-full" @click="openSheet">Open sheet</SpecularButton>
              <p v-if="sheetStatus" class="text-center text-xs text-white/60" role="status">{{ sheetStatus }}</p>
            </div>
          </Transition>
        </aside>
      </div>
    </div>
  </section>
</template>

<style scoped>
.chip {
  border-radius: 9999px;
  border: 1px solid rgb(255 255 255 / 0.15);
  background: rgb(255 255 255 / 0.04);
  padding: 0.35rem 0.85rem;
  font-size: 0.8rem;
  color: rgb(255 255 255 / 0.8);
  transition: background-color 0.2s, border-color 0.2s, color 0.2s;
}
.chip:hover {
  border-color: rgb(255 255 255 / 0.35);
  color: #fff;
}
.chip.chip-on {
  background: #fff;
  border-color: #fff;
  color: #000;
}
.tile {
  display: flex;
  flex-direction: column;
  border-radius: 0.75rem;
  border: 1px solid rgb(255 255 255 / 0.1);
  background: rgb(255 255 255 / 0.03);
  padding: 0.35rem 0;
  line-height: 1.2;
}
.tile-label {
  font-size: 10px;
  color: rgb(255 255 255 / 0.5);
}
.tile-value {
  font-size: 0.95rem;
  font-weight: 500;
}
.scroll-area {
  scrollbar-width: thin;
  scrollbar-color: rgb(255 255 255 / 0.25) transparent;
}
.preview-enter-active,
.preview-leave-active {
  transition: opacity 0.2s ease, transform 0.2s ease;
}
.preview-enter-from {
  opacity: 0;
  transform: translateY(6px);
}
.preview-leave-to {
  opacity: 0;
  transform: translateY(-6px);
}
</style>
