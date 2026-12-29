<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRoute } from 'vue-router'
import { storeToRefs } from 'pinia'
import ConfirmDialog from '@/components/ConfirmDialog.vue'
import CombatTab from '@/components/character/CombatTab.vue'
import InventoryTab from '@/components/character/InventoryTab.vue'
import OverviewTab from '@/components/character/OverviewTab.vue'
import SpellsTab from '@/components/character/SpellsTab.vue'
import StoryTab from '@/components/character/StoryTab.vue'
import { ABILITY_KEYS } from '@/data/characters'
import { addTemp, damage, fmt, heal, mod, passiveWisdom } from '@/lib/rules'
import { useCharacterStore } from '@/stores/characters'

const TABS = {
  Overview: OverviewTab,
  Combat: CombatTab,
  Spells: SpellsTab,
  Inventory: InventoryTab,
  Story: StoryTab,
}

const route = useRoute()
const store = useCharacterStore()
const { characters, saveError } = storeToRefs(store)

const status = ref('Loading…')
store
  .load()
  .then(() => (status.value = 'Character not found.'))
  .catch(() => (status.value = 'Could not load your saved characters.'))

const character = computed(() => characters.value.find((c) => c.id === route.params.id))
const tab = ref<keyof typeof TABS>('Overview')

// ---------- hit points ----------
const amount = ref<number | ''>('')
const points = computed(() => Math.max(0, Math.floor(Number(amount.value) || 0)))

function changeHp(apply: typeof damage) {
  if (!character.value || !points.value) return
  const n = points.value
  store.update(character.value.id, (c) => (c.hp = apply(c.hp, n)))
  amount.value = ''
}

const DEATH_SAVES = { successes: '#4ade80', failures: '#f87171' }

/** Marks up to the nth circle; pressing the last marked one clears it. */
function markDeathSave(kind: keyof typeof DEATH_SAVES, n: number) {
  if (!character.value) return
  store.update(character.value.id, (c) => {
    const saves = c.hp.deathSaves ?? { successes: 0, failures: 0 }
    c.hp.deathSaves = { ...saves, [kind]: saves[kind] === n ? n - 1 : n }
  })
}

const restDialog = ref<InstanceType<typeof ConfirmDialog> | null>(null)
async function longRest() {
  if (!character.value) return
  const { id } = character.value
  if (!(await restDialog.value?.ask())) return
  store.update(id, (c) => {
    c.hp = { ...c.hp, cur: c.hp.max, temp: 0, deathSaves: undefined }
    for (const slot of c.slots) slot.used = 0
  })
}
</script>

<template>
  <!-- On large screens the page is one screen tall and only the open tab scrolls. -->
  <section class="mx-auto flex w-full max-w-7xl flex-col px-3 pt-32 sm:px-6 pb-16 lg:h-[max(100vh,56rem)] lg:pb-8">
    <div
      class="flex flex-col gap-6 rounded-3xl border border-white/10 bg-white/[0.04] p-3 shadow-2xl sm:p-6 shadow-black/50 backdrop-blur-md lg:min-h-0 lg:flex-1"
    >
      <p v-if="saveError" class="text-sm text-red-300" role="alert">{{ saveError }}</p>
      <p v-if="!character" class="py-20 text-center text-white/60" role="status">{{ status }}</p>

      <div v-else class="grid grid-cols-[minmax(0,1fr)] gap-6 lg:min-h-0 lg:flex-1 lg:grid-cols-[18rem_minmax(0,1fr)]">
        <!-- Always visible: who the character is, hit points and core stats -->
        <aside class="panel flex flex-col gap-3 lg:min-h-0 lg:overflow-y-auto scroll-area">
          <img
            :src="character.portrait"
            alt=""
            class="h-18 w-full shrink-0 rounded-xl object-cover"
            :style="{ boxShadow: `0 0 0 1px ${character.accent}55` }"
          />
          <div>
            <h1 class="text-xl leading-tight font-medium">{{ character.name }}</h1>
            <p class="mt-1 text-sm text-white/60">Level {{ character.level }} {{ character.race }} {{ character.cls }}</p>
            <p v-if="character.subclass" class="text-sm text-white/60">{{ character.subclass }}</p>
          </div>

          <div>
            <div class="flex flex-wrap items-baseline justify-center gap-x-4 leading-none">
              <p v-if="character.hp.temp" class="text-sky-400">
                <span class="text-2xl font-bold">+{{ character.hp.temp }}</span> <span class="text-xs">temp</span>
              </p>
              <p>
                <span class="text-4xl font-bold text-red-500">{{ character.hp.cur }}</span>
                <span class="text-white/60"> / {{ character.hp.max }} HP</span>
              </p>
            </div>
            <!-- Temporary hit points extend the bar, so both parts keep the same scale. -->
            <div class="mt-1.5 mb-2 flex h-1.5 overflow-hidden rounded-xs bg-white/10" :class="{ 'gap-1': character.hp.temp }">
              <div
                v-for="(value, color) in { 'bg-sky-400': character.hp.temp ?? 0, 'bg-red-500': character.hp.cur }"
                :key="color"
                class="h-full transition-[width] duration-500"
                :class="color"
                :style="{ width: `${(value / (character.hp.max + (character.hp.temp ?? 0))) * 100}%` }"
              />
            </div>
            <input
              v-model.number="amount"
              type="number"
              min="1"
              class="field text-center"
              placeholder="Amount"
              aria-label="Hit points to change"
            />
            <div class="mt-2 grid grid-cols-3 gap-1.5">
              <button type="button" class="chip px-0" :disabled="!points" @click="changeHp(damage)">Damage</button>
              <button type="button" class="chip px-0" :disabled="!points" @click="changeHp(heal)">Heal</button>
              <button type="button" class="chip px-0" :disabled="!points" @click="changeHp(addTemp)">Temp HP</button>
            </div>
          </div>

          <div class="grid grid-cols-3 gap-1.5 text-center">
            <div class="tile"><span class="tile-label">AC</span><span class="tile-value">{{ character.ac }}</span></div>
            <div class="tile"><span class="tile-label">Initiative</span><span class="tile-value">{{ fmt(mod(character.abilities.dex)) }}</span></div>
            <div class="tile"><span class="tile-label">Speed</span><span class="tile-value">{{ character.speed }}</span></div>
            <div v-for="key in ABILITY_KEYS" :key="key" class="tile">
              <span class="tile-label uppercase">{{ key }}</span>
              <span class="tile-value">{{ fmt(mod(character.abilities[key])) }}</span>
              <span class="text-[10px] text-white/50">{{ character.abilities[key] }}</span>
            </div>
            <div class="tile col-span-3 flex-row items-center justify-between px-3">
              <span class="tile-label">Passive Wisdom (Perception)</span>
              <span class="tile-value">{{ passiveWisdom(character) }}</span>
            </div>
          </div>

          <div>
            <h2 class="mb-1.5 text-sm font-medium">Death saves</h2>
            <div v-for="(color, kind) in DEATH_SAVES" :key="kind" class="flex items-center gap-1">
              <span class="flex-1 text-xs text-white/60 capitalize">{{ kind }}</span>
              <button
                v-for="n in 3"
                :key="n"
                type="button"
                class="p-1"
                :aria-label="`${kind} ${n} of 3`"
                :aria-pressed="(character.hp.deathSaves?.[kind] ?? 0) >= n"
                @click="markDeathSave(kind, n)"
              >
                <span
                  class="block size-4 rounded-full border"
                  :style="{
                    borderColor: color,
                    background: (character.hp.deathSaves?.[kind] ?? 0) >= n ? color : 'transparent',
                  }"
                />
              </button>
            </div>
          </div>

          <button type="button" class="chip mt-auto" @click="longRest">Long rest</button>
        </aside>

        <div class="panel flex flex-col gap-5 lg:min-h-0">
          <div class="flex flex-wrap gap-2" role="tablist" aria-label="Character sections">
            <button
              v-for="(_, name) in TABS"
              :id="`tab-${name}`"
              :key="name"
              type="button"
              role="tab"
              class="chip"
              :class="{ 'chip-on': tab === name }"
              :aria-selected="tab === name"
              aria-controls="tab-panel"
              @click="tab = name"
            >
              {{ name }}
            </button>
          </div>
          <div
            id="tab-panel"
            role="tabpanel"
            :aria-labelledby="`tab-${tab}`"
            class="scroll-area lg:min-h-0 lg:flex-1 lg:overflow-y-auto lg:pr-3"
          >
            <component :is="TABS[tab]" :character="character" />
          </div>
        </div>
      </div>
    </div>

    <ConfirmDialog ref="restDialog" title="Take a long rest?" action="Long rest">
      This restores all hit points and spell slots, and clears temporary hit points and death saves.
    </ConfirmDialog>
  </section>
</template>
