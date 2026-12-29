<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import CharacterPicture from '@/components/CharacterPicture.vue'
import ConfirmDialog from '@/components/ConfirmDialog.vue'
import ImportScroll from '@/components/ImportScroll.vue'
import IlluminatedInitial from '@/components/IlluminatedInitial.vue'
import allIcon from '@/assets/carved/medal-all.webp'
import flourish from '@/assets/carved/flourish.webp'

// ---------- data ----------
import { storeToRefs } from 'pinia'
import { ABILITY_KEYS, type Character, type CharacterClass } from '@/data/characters'
import { shield } from '@/lib/art'
import { mergeImport } from '@/lib/mergeImport'
import { parseSheet } from '@/lib/parseSheet'
import { readPdfFields } from '@/lib/readPdf'
import { fmt, mod } from '@/lib/rules'
import { useCharacterStore } from '@/stores/characters'

const store = useCharacterStore()
const { characters } = storeToRefs(store)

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

function clearFilters() {
  query.value = ''
  classFilter.value = ''
}

// ---------- selection and preview ----------
const selectedId = ref(characters.value[0]?.id ?? '')
const selected = computed<Character | undefined>(() => characters.value.find((c) => c.id === selectedId.value))

// ---------- buttons ----------
const replaceDialog = ref<InstanceType<typeof ConfirmDialog> | null>(null)
const fileInput = ref<HTMLInputElement | null>(null)
const status = ref('')
const scroll = ref<InstanceType<typeof ImportScroll> | null>(null)

store
  .load()
  .then(() => (selectedId.value ||= characters.value[0]?.id ?? ''))
  .catch(() => (status.value = 'Could not load your saved characters.'))

async function onFile(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  input.value = '' // lets the same file be picked again
  if (!file) return
  status.value = ''
  scroll.value?.open(`Reading “${file.name}”…`)
  try {
    const character = parseSheet(await readPdfFields(file))
    const saved = characters.value.find((c) => c.id === character.id)
    if (saved && !(await replaceDialog.value?.ask())) {
      scroll.value?.close()
      status.value = 'Import cancelled.'
      return
    }
    await store.save(saved ? mergeImport(saved, character) : character)
    clearFilters()
    selectedId.value = character.id
    const done = `${character.name} imported.`
    await scroll.value?.finish(done)
    status.value = done
  } catch (error) {
    scroll.value?.close()
    status.value = error instanceof Error ? error.message : 'Could not import this sheet.'
  }
}

const removeDialog = ref<InstanceType<typeof ConfirmDialog> | null>(null)
async function removeSelected() {
  const character = selected.value
  if (!character || !(await removeDialog.value?.ask())) return
  try {
    await store.remove(character.id)
    if (!filtered.value.length) clearFilters()
    selectedId.value = filtered.value[0]?.id ?? ''
    status.value = `${character.name} removed.`
  } catch {
    status.value = `Could not remove ${character.name}.`
  }
}

const router = useRouter()
function openSheet() {
  router.push({ name: 'character', params: { id: selectedId.value } })
}
</script>

<template>
  <!-- On large screens the page is exactly one screen tall and only the ledger scrolls. -->
  <section
    class="mx-auto flex w-full max-w-[98rem] flex-col px-2 pt-16 pb-3.5 sm:px-6 lg:h-[calc(max(100dvh,900px)-3rem)]"
  >
    <div class="codex codex-crowned grid grid-cols-[minmax(0,1fr)] gap-y-3 lg:min-h-0 lg:flex-1 lg:grid-cols-[minmax(0,1fr)_2.1rem_22rem]">
      <div class="flex flex-col lg:min-h-0">
        <!-- Class filter -->
        <div class="arcade scroll-area flex shrink-0 overflow-x-auto" role="group" aria-label="Filter by class">
          <button
            type="button"
            class="niche"
            :class="{ 'niche-on': classFilter === '' }"
            :aria-pressed="classFilter === ''"
            @click="classFilter = ''"
          >
            <span><img :src="allIcon" alt="" /></span>
            <span>All {{ characters.length }}</span>
          </button>
          <button
            v-for="[cls, count] in classCounts"
            :key="cls"
            type="button"
            class="niche"
            :class="{ 'niche-on': classFilter === cls }"
            :aria-pressed="classFilter === cls"
            @click="classFilter = classFilter === cls ? '' : cls"
          >
            <span><img :src="shield(cls)" alt="" /></span>
            <span>{{ cls }} {{ count }}</span>
          </button>
        </div>

        <div class="band z-10 flex flex-wrap items-center gap-x-5 gap-y-2 px-4 py-3">
          <input
            v-model="query"
            type="search"
            aria-label="Search characters"
            placeholder="Search by name, race or class"
            class="field max-w-96 flex-1 max-sm:min-w-full"
          />
          <p v-if="status" class="text-vellum" role="status">{{ status }}</p>
          <button type="button" class="btn btn-seal ml-auto" @click="fileInput?.click()">Import PDF sheet</button>
          <input ref="fileInput" type="file" accept=".pdf,application/pdf" class="hidden" @change="onFile" />
        </div>

        <div class="parchment margin-vine flex min-h-96 flex-col pr-2 lg:min-h-0 lg:flex-1">
          <!-- Fills the empty foot of a short list -->
          <img
            v-if="filtered.length < 3"
            :src="flourish"
            alt=""
            class="grow-branch pointer-events-none absolute right-3 bottom-3 w-[34rem] max-w-[80%]"
          />

          <header class="relative flex items-center gap-4 pt-5 pb-3">
            <IlluminatedInitial text="My Characters" class="size-16 shrink-0 sm:size-20" />
            <div>
              <h1 class="font-gothic text-3xl font-semibold sm:text-5xl">My Characters</h1>
              <p class="text-xl font-medium italic">
                <template v-if="filtered.length === characters.length">{{ characters.length }} adventurer{{ characters.length === 1 ? '' : 's' }}</template>
                <template v-else>Showing {{ filtered.length }} of {{ characters.length }} adventurers</template>
              </p>
            </div>
          </header>

          <div v-if="filtered.length" class="ledger strip relative mr-[18px] !px-4 text-xl font-semibold">
            <span /><span>Name</span><span>Class</span><span class="num">Level</span
            ><span class="num">Armour</span><span class="num">Hit points</span>
          </div>

          <div class="scroll-area relative lg:min-h-0 lg:flex-1 lg:overflow-y-scroll">
            <ul v-if="filtered.length">
              <li v-for="c in filtered" :key="c.id">
                <button
                  type="button"
                  class="ledger row row-pick w-full px-2 py-1 text-left text-xl font-semibold sm:px-4 sm:text-[1.4rem] 2xl:text-2xl"
                  :class="{ 'row-on': c.id === selectedId }"
                  :aria-pressed="c.id === selectedId"
                  @click="selectedId = c.id"
                >
                  <img v-if="c.picture" :src="c.picture" alt="" class="picture my-1 size-12 sm:size-14" />
                  <img v-else :src="shield(c.cls)" alt="" class="my-1 h-13 sm:h-15" />
                  <span class="min-w-0">
                    <span class="block text-xl leading-tight font-bold break-words sm:text-[1.7rem]">{{ c.name }}</span>
                    <span class="block text-lg leading-tight font-medium italic sm:text-xl">
                      {{ c.race }}<span class="sm:hidden">&nbsp;{{ c.cls }}, {{ c.level }}</span>
                    </span>
                  </span>
                  <span class="max-sm:hidden">{{ c.cls }}</span>
                  <span class="num max-sm:hidden">{{ c.level }}</span>
                  <span class="num max-sm:hidden">{{ c.ac }}</span>
                  <span class="num">{{ c.hp.cur }}/{{ c.hp.max }}</span>
                </button>
              </li>
            </ul>
            <div v-else class="flex flex-col items-center gap-2 py-14 text-center text-lg">
              <template v-if="characters.length">
                <p class="rubric">No adventurers match</p>
                <p>Try another name, or clear the filters.</p>
                <button type="button" class="btn mt-2" @click="clearFilters">Clear filters</button>
              </template>
              <template v-else>
                <p class="rubric">No adventurers yet</p>
                <p>Import a PDF sheet to add your first one.</p>
              </template>
            </div>
          </div>
        </div>
      </div>

      <div class="column z-10 max-lg:hidden" />

      <!-- Preview: the arch takes any spare height, so everything stays visible. -->
      <aside class="leaf-lapis flex flex-col p-5 lg:min-h-0" aria-live="polite">
        <Transition name="preview" mode="out-in">
          <div v-if="selected" :key="selected.id" class="flex flex-col gap-3 lg:min-h-0 lg:flex-1">
            <!-- Taller than this, the arch would be wider than the panel -->
            <div class="arch relative mx-auto aspect-[34/31] w-full max-w-[17.5rem] lg:w-auto lg:max-w-none lg:max-h-[17.75rem] lg:min-h-40 lg:flex-1">
              <CharacterPicture :character="selected" class="group absolute inset-x-[24.4%] top-[9%] bottom-0">
                <span v-if="selected.picture" class="alcove"><img :src="selected.picture" alt="" /></span>
                <img
                  :src="shield(selected.cls)"
                  alt=""
                  class="absolute inset-x-0 mx-auto drop-shadow-[6px_12px_9px_rgb(0_0_0/0.85)]"
                  :class="selected.picture ? 'bottom-[3%] h-[25%]' : 'bottom-[17%] h-[60%]'"
                />
                <span v-if="!selected.picture" class="btn absolute inset-x-0 bottom-[2%] mx-auto w-fit group-hover:brightness-130">Add picture</span>
              </CharacterPicture>
            </div>

            <div class="text-center">
              <h2 class="font-gothic text-3xl leading-none font-semibold gilt">{{ selected.name }}</h2>
              <p class="mt-1 text-lg italic">Level {{ selected.level }} {{ selected.race }} {{ selected.cls }}</p>
            </div>

            <div>
              <div class="flex justify-between text-lg">
                <span>Hit points</span>
                <span>{{ selected.hp.cur }} / {{ selected.hp.max }}</span>
              </div>
              <div class="trough">
                <div class="glass" :style="{ width: `${(selected.hp.cur / selected.hp.max) * 100}%`, '--glass': '#b3261c' }" />
              </div>
            </div>

            <div class="grid grid-cols-3 gap-1.5">
              <div class="tile"><span class="tile-label">Armour</span><span class="tile-value">{{ selected.ac }}</span></div>
              <div class="tile"><span class="tile-label">Speed</span><span class="tile-value">{{ selected.speed }}</span></div>
              <div class="tile"><span class="tile-label">Initiative</span><span class="tile-value">{{ fmt(mod(selected.abilities.dex)) }}</span></div>
            </div>

            <div class="grid grid-cols-6 gap-1.5">
              <div v-for="key in ABILITY_KEYS" :key="key" class="tile">
                <span class="tile-label capitalize">{{ key }}</span>
                <span class="tile-value">{{ fmt(mod(selected.abilities[key])) }}</span>
                <span class="tile-label">{{ selected.abilities[key] }}</span>
              </div>
            </div>

            <p class="text-center text-lg">
              Signature feature: <span class="text-gold">{{ selected.feature }}</span>
            </p>

            <div class="flex gap-2">
              <button type="button" class="btn btn-seal flex-1 text-xl" @click="openSheet">Open sheet</button>
              <button type="button" class="btn px-3 text-lg" @click="removeSelected">Remove</button>
            </div>
          </div>
        </Transition>
      </aside>
    </div>

    <ImportScroll ref="scroll" />
    <ConfirmDialog ref="replaceDialog" title="Update this character?" action="Update">
      Hit points, stats, spells, items and texts will be replaced by the ones in the sheet. Your journal, people,
      companions, notes and feature counters are kept.
    </ConfirmDialog>
    <ConfirmDialog ref="removeDialog" :title="`Remove ${selected?.name}?`" action="Remove">
      The character is deleted for good, including the journal, people, companions and notes. Importing the PDF again only
      brings back what is in the sheet.
    </ConfirmDialog>
  </section>
</template>

<style scoped>
.ledger {
  display: grid;
  grid-template-columns: 3rem minmax(0, 1fr) auto;
  gap: 0.6rem;
  align-items: center;
}
.ledger {
  /* Near-black ink with a pale halo, so it stands out from the paper grain and the cracked gold */
  color: #140a03;
  text-shadow:
    0 0 2px rgb(255 243 205 / 0.9),
    0 0 5px rgb(255 243 205 / 0.65);
}
/* The arch gives up the height these take */
aside .tile-label {
  font-size: 0.95rem;
  opacity: 1;
}
aside .tile-value {
  font-size: 1.4rem;
}
.ledger.strip {
  display: none;
}
@media (width >= 40rem) {
  .ledger,
  .ledger.strip {
    display: grid;
    gap: 0.5rem;
    grid-template-columns: 3.4rem minmax(0, 1fr) 6.9rem 3.9rem 5.1rem 6.4rem;
  }
}
.num {
  text-align: right;
}
@media (width >= 96rem) {
  .ledger,
  .ledger.strip {
    gap: 0.8rem;
    grid-template-columns: 3.4rem minmax(0, 1fr) 8.5rem 5rem 6.5rem 8rem;
  }
}
/* Ruled columns, as in an account book */
@media (width >= 40rem) {
  .ledger > :nth-child(n + 3) {
    display: grid;
    align-items: center;
    align-self: stretch;
    border-left: 1px solid rgb(66 40 14 / 0.28);
    padding-left: 0.6rem;
  }
}
.arch {
  background: 
    url('@/assets/carved/plinth.webp') bottom / 100% auto no-repeat,
    url('@/assets/carved/arch.webp') top / 100% auto no-repeat,
    url('@/assets/carved/arch-side.webp') bottom / 100% auto repeat-y;
  filter: drop-shadow(0 6px 8px rgb(0 0 0 / 0.8));
}
/* The picture fills the opening of the arch; the outline is the one the arch was modelled with. */
.alcove {
  position: absolute;
  inset: 0 0 17.6%;
  mask: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 1 1' preserveAspectRatio='none'%3E%3Cpath d='M0 1V.656A1.015 .761 0 0 1 .5 0A1.015 .761 0 0 1 1 .656V1Z'/%3E%3C/svg%3E")
    center / 100% 100%;
}
.alcove img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: 50% 20%;
}
/* Shade from the arch, so the picture sits behind it */
.alcove::after {
  position: absolute;
  inset: 0;
  content: '';
  background: linear-gradient(rgb(0 0 0 / 0.55), transparent 30%);
  box-shadow: inset 0 0 1.6rem rgb(0 0 0 / 0.75);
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
