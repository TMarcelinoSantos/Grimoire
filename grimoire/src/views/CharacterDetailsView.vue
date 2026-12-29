<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRoute } from 'vue-router'
import { storeToRefs } from 'pinia'
import CharacterPicture from '@/components/CharacterPicture.vue'
import ConfirmDialog from '@/components/ConfirmDialog.vue'
import IlluminatedInitial from '@/components/IlluminatedInitial.vue'
import IvyGrowth from '@/components/IvyGrowth.vue'
import CombatTab from '@/components/character/CombatTab.vue'
import CompanionsTab from '@/components/character/CompanionsTab.vue'
import ConditionsTab from '@/components/character/ConditionsTab.vue'
import DiceTab from '@/components/character/DiceTab.vue'
import FeaturesTab from '@/components/character/FeaturesTab.vue'
import InventoryTab from '@/components/character/InventoryTab.vue'
import JournalTab from '@/components/character/JournalTab.vue'
import OverviewTab from '@/components/character/OverviewTab.vue'
import PeopleTab from '@/components/character/PeopleTab.vue'
import RollToast from '@/components/character/RollToast.vue'
import SpellsTab from '@/components/character/SpellsTab.vue'
import StoryTab from '@/components/character/StoryTab.vue'
import { ABILITY_KEYS } from '@/data/characters'
import { medal, shield } from '@/lib/art'
import { curve, vine } from '@/lib/ivy'
import { addTemp, damage, fmt, heal, longRest, mod, passiveWisdom, shortRest } from '@/lib/rules'
import { useCharacterStore } from '@/stores/characters'
import { useRollStore } from '@/stores/rolls'

const TABS = {
  Overview: OverviewTab,
  Features: FeaturesTab,
  Combat: CombatTab,
  Spells: SpellsTab,
  Conditions: ConditionsTab,
  Inventory: InventoryTab,
  Companions: CompanionsTab,
  Journal: JournalTab,
  People: PeopleTab,
  Story: StoryTab,
  Dice: DiceTab,
}

const route = useRoute()
const store = useCharacterStore()
const rolls = useRollStore()
const { characters, saveError } = storeToRefs(store)

const status = ref('Loading…')
store
  .load()
  .then(() => (status.value = 'Character not found.'))
  .catch(() => (status.value = 'Could not load your saved characters.'))

const character = computed(() => characters.value.find((c) => c.id === route.params.id))
const tab = ref<keyof typeof TABS>('Overview')

/** What is affecting the character, shown on the ribbon under every tab. */
const effects = computed(() => {
  const c = character.value
  if (!c) return []
  return [
    c.concentration && `Concentrating on ${c.concentration}`,
    ...c.conditions,
    c.exhaustion && `Exhaustion ${c.exhaustion}`,
  ].filter(Boolean)
})

// ---------- hit points ----------
const amount = ref<number | ''>('')
const points = computed(() => Math.max(0, Math.floor(Number(amount.value) || 0)))

function changeHp(apply: typeof damage) {
  if (!character.value || !points.value) return
  const n = points.value
  store.update(character.value.id, (c) => (c.hp = apply(c.hp, n)))
  amount.value = ''
}

/** Ivy along the foot of the bar, as long as the hit points that are left. */
const lifeVine = (w: number, h: number) =>
  vine(
    curve(60, (t) => [2 + (w - 4) * t, h - 1 + 2 * Math.sin(t * 16)]),
    {
      size: 14,
      every: 14,
      width: 1.8,
      flowers: [
        { at: 0.18, sprite: 'rose' },
        { at: 0.42, sprite: 'bluet' },
        { at: 0.66, sprite: 'rose' },
        { at: 0.9, sprite: 'bluet' },
      ],
    },
  )

const DEATH_SAVES = { successes: 'gem-green', failures: 'gem-red' }

/** Marks up to the nth circle; pressing the last marked one clears it. */
function markDeathSave(kind: keyof typeof DEATH_SAVES, n: number) {
  if (!character.value) return
  store.update(character.value.id, (c) => {
    const saves = c.hp.deathSaves ?? { successes: 0, failures: 0 }
    c.hp.deathSaves = { ...saves, [kind]: saves[kind] === n ? n - 1 : n }
  })
}

const shortDialog = ref<InstanceType<typeof ConfirmDialog> | null>(null)
const longDialog = ref<InstanceType<typeof ConfirmDialog> | null>(null)
async function rest(dialog: typeof longDialog.value, apply: typeof longRest) {
  if (!character.value) return
  const { id } = character.value
  if (await dialog?.ask()) store.update(id, apply)
}
</script>

<template>
  <!-- On large screens the page is one screen tall and only the open tab scrolls. -->
  <section
    class="mx-auto flex w-full max-w-[98rem] flex-col px-2 pt-16 pb-3.5 sm:px-6 lg:h-[calc(max(100dvh,900px)-3rem)]"
  >
    <p v-if="saveError" class="mb-6 text-center text-lg text-[#ff9c8c]" role="alert">{{ saveError }}</p>

    <div v-if="!character" class="codex codex-crowned">
      <p class="parchment py-20 text-center text-xl" role="status">{{ status }}</p>
    </div>

    <div
      v-else
      class="codex codex-crowned grid grid-cols-[minmax(0,1fr)] gap-y-3 lg:min-h-0 lg:flex-1 lg:grid-cols-[20.5rem_2.1rem_minmax(0,1fr)]"
    >
      <!-- Always visible: who the character is, hit points and core stats -->
      <aside class="leaf-lapis scroll-area flex flex-col gap-2 px-4 py-3 lg:min-h-0 lg:overflow-y-auto">
        <div class="flex items-center gap-3">
          <CharacterPicture :character="character" class="group relative size-20 shrink-0">
            <img v-if="character.picture" :src="character.picture" alt="" class="picture size-full" />
            <template v-else>
              <IlluminatedInitial :text="character.name" class="size-full" />
              <span class="btn absolute -right-1.5 -bottom-1.5 px-1 py-0 group-hover:brightness-130">+</span>
            </template>
          </CharacterPicture>
          <div class="min-w-0 flex-1">
            <h1 class="font-gothic text-3xl leading-[0.95] font-semibold gilt">{{ character.name }}</h1>
            <p class="mt-1 leading-tight italic">
              Level {{ character.level }} {{ character.race }} {{ character.cls }}
              <template v-if="character.subclass"><br />{{ character.subclass }}</template>
            </p>
          </div>
          <img :src="shield(character.cls)" alt="" class="h-14 shrink-0" />
        </div>

        <div class="relative">
          <div class="flex flex-wrap items-baseline justify-center gap-x-4 leading-none">
            <p v-if="character.hp.temp" class="text-[#8fbdf0]">
              <span class="text-3xl font-semibold">+{{ character.hp.temp }}</span> temp
            </p>
            <p class="text-lg">
              <span class="text-5xl font-semibold text-[#ea6a58]">{{ character.hp.cur }}</span> / {{ character.hp.max }} HP
            </p>
          </div>
          <!-- Temporary hit points extend the bar, so both parts keep the same scale. -->
          <div
            class="trough mt-1.5 mb-2"
            :class="{ 'gap-1': character.hp.temp }"
          >
            <div
              v-for="(value, color) in {
                '#3f7fd0': character.hp.temp ?? 0,
                '#b3261c': character.hp.cur,
              }"
              :key="color"
              class="glass"
              :style="{ '--glass': color, width: `${(value / (character.hp.max + (character.hp.temp ?? 0))) * 100}%` }"
            />
          </div>
          <IvyGrowth
            :build="lifeVine"
            :to="Math.min(1, (character.hp.cur + (character.hp.temp ?? 0)) / (character.hp.max + (character.hp.temp ?? 0)))"
            :pad="[14, 120]"
          />
          <input
            v-model.number="amount"
            type="number"
            min="1"
            class="field text-center"
            placeholder="Amount"
            aria-label="Hit points to change"
          />
          <div class="mt-2 grid grid-cols-3 gap-1.5">
            <button type="button" class="btn px-0" :disabled="!points" @click="changeHp(damage)">Damage</button>
            <button type="button" class="btn px-0" :disabled="!points" @click="changeHp(heal)">Heal</button>
            <button type="button" class="btn px-0" :disabled="!points" @click="changeHp(addTemp)">Temp HP</button>
          </div>
        </div>

        <div class="grid grid-cols-3 gap-1.5">
          <div class="tile"><span class="tile-label">Armour</span><span class="tile-value">{{ character.ac }}</span></div>
          <button type="button" class="tile" @click="rolls.check('Initiative', mod(character.abilities.dex))">
            <span class="tile-label">Initiative</span><span class="tile-value">{{ fmt(mod(character.abilities.dex)) }}</span>
          </button>
          <div class="tile"><span class="tile-label">Speed</span><span class="tile-value">{{ character.speed }}</span></div>
          <button
            v-for="key in ABILITY_KEYS"
            :key="key"
            type="button"
            class="tile"
            @click="rolls.check(`${key.toUpperCase()} check`, mod(character.abilities[key]))"
          >
            <span class="tile-label capitalize">{{ key }}</span>
            <span class="tile-value">{{ fmt(mod(character.abilities[key])) }}</span>
            <span class="tile-label">{{ character.abilities[key] }}</span>
          </button>
          <div class="tile col-span-3 flex-row justify-between px-3">
            <span>Passive Wisdom (Perception)</span>
            <span class="tile-value">{{ passiveWisdom(character) }}</span>
          </div>
        </div>

        <div>
          <h2 class="font-gothic text-xl leading-tight gilt">Death saves</h2>
          <div class="grid grid-cols-2 gap-x-4">
          <div v-for="(gem, kind) in DEATH_SAVES" :key="kind" >
            <span class="capitalize">{{ kind }}</span>
            <span class="flex">
            <button
              v-for="n in 3"
              :key="n"
              type="button"
              class="pr-1.5"
              :aria-label="`${kind} ${n} of 3`"
              :aria-pressed="(character.hp.deathSaves?.[kind] ?? 0) >= n"
              @click="markDeathSave(kind, n)"
            >
              <span
                class="bezant"
                :class="[gem, { 'bezant-on': (character.hp.deathSaves?.[kind] ?? 0) >= n }]"
              />
            </button>
            </span>
          </div>
          </div>
        </div>

        <div class="mt-auto grid grid-cols-2 gap-2">
          <button type="button" class="btn btn-seal px-0 text-xl" @click="rest(shortDialog, shortRest)">Short rest</button>
          <button type="button" class="btn btn-seal px-0 text-xl" @click="rest(longDialog, longRest)">Long rest</button>
        </div>
      </aside>

      <div class="column z-10 max-lg:hidden" />

      <div class="flex flex-col lg:min-h-0">
        <div class="arcade scroll-area flex shrink-0 overflow-x-auto" role="tablist" aria-label="Character sections">
          <button
            v-for="(_, name) in TABS"
            :id="`tab-${name}`"
            :key="name"
            type="button"
            role="tab"
            class="niche"
            :class="{ 'niche-on': tab === name }"
            :aria-selected="tab === name"
            aria-controls="tab-panel"
            @click="tab = name"
          >
            <span><img :src="medal(name)" alt="" /></span>
            <span>{{ name }}</span>
          </button>
        </div>
        <div class="band z-10 min-h-6 shrink-0 px-4 text-center text-lg font-semibold" :class="{ 'py-1.5': effects.length }">
          {{ effects.join(' · ') }}
        </div>
        <div class="parchment margin-vine flex flex-col pr-2 lg:min-h-0 lg:flex-1">
          <div
            id="tab-panel"
            role="tabpanel"
            :aria-labelledby="`tab-${tab}`"
            class="scroll-area py-5 pr-3 text-lg lg:min-h-0 lg:flex-1 lg:overflow-y-auto"
          >
            <component :is="TABS[tab]" :character="character" />
          </div>
        </div>
      </div>
    </div>

    <RollToast />
    <ConfirmDialog ref="shortDialog" title="Take a short rest?" action="Short rest">
      This restores the features that come back after a short rest, and a Warlock's spell slots. To spend hit dice, roll
      them and use Heal.
    </ConfirmDialog>
    <ConfirmDialog ref="longDialog" title="Take a long rest?" action="Long rest">
      This restores all hit points, spell slots and features, removes one level of exhaustion, and clears temporary hit
      points, death saves and concentration.
    </ConfirmDialog>
  </section>
</template>
