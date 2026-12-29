<script setup lang="ts">
import { computed, ref } from 'vue'
import DetailLeaf from '@/components/character/DetailLeaf.vue'
import SpellDetails from '@/components/character/SpellDetails.vue'
import type { Character, Spell } from '@/data/characters'
import { fmt, spellAttack } from '@/lib/rules'
import { findSpell } from '@/lib/srd'
import { useCharacterStore } from '@/stores/characters'

const props = defineProps<{ character: Character }>()
const store = useCharacterStore()

const attackBonus = computed(() => spellAttack(props.character))

const query = ref('')
const levels = computed(() => {
  const q = query.value.trim().toLowerCase()
  return Array.from({ length: 10 }, (_, level) => ({
    level,
    slot: props.character.slots[level - 1],
    spells: props.character.spells
      .filter((s) => s.level === level && s.name.toLowerCase().includes(q))
      .sort((a, b) => a.name.localeCompare(b.name)),
  })).filter((l) => l.spells.length || (!q && l.slot?.max))
})

// ---------- details of the selected spell ----------
const leaf = ref<InstanceType<typeof DetailLeaf> | null>(null)
const selectedName = ref('')
const selected = computed(
  () =>
    props.character.spells.find((s) => s.name === selectedName.value) ?? levels.value[0]?.spells[0],
)
function select(spell: string) {
  selectedName.value = spell
  leaf.value?.show()
}

const useSlots = (level: number, count: number) =>
  store.update(props.character.id, (c) => {
    const slot = c.slots[level - 1]
    if (slot) slot.used = Math.min(slot.max, Math.max(0, slot.used + count))
  })

/** Spends a slot and, for a spell that needs it, moves concentration to that spell. */
async function cast(spell: Spell) {
  useSlots(spell.level, 1)
  const rules = await findSpell(spell.name).catch(() => undefined)
  if (rules?.concentration) store.update(props.character.id, (c) => (c.concentration = spell.name))
}

const name = ref('')
const level = ref(0)
const message = ref('')
function add() {
  const spell = { name: name.value.trim(), level: level.value }
  if (!spell.name) return
  if (props.character.spells.some((s) => s.name.toLowerCase() === spell.name.toLowerCase())) {
    message.value = `${spell.name} is already in the list.`
    return
  }
  store.update(props.character.id, (c) => c.spells.push(spell))
  name.value = ''
  message.value = ''
}

const remove = (spell: string) =>
  store.update(props.character.id, (c) => (c.spells = c.spells.filter((s) => s.name !== spell)))
</script>

<template>
  <div
    class="lg:grid lg:h-full lg:gap-5"
    :class="{ 'lg:grid-cols-[minmax(0,1fr)_21rem]': selected }"
  >
    <div class="scroll-area flex flex-col gap-6 lg:min-h-0 lg:overflow-y-auto lg:pr-3">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <dl v-if="attackBonus !== undefined" class="flex flex-wrap gap-3">
          <div
            v-for="[label, value, hint] in [
              ['Save DC', 8 + attackBonus, 'Enemies must roll this to resist'],
              ['Spell attack', fmt(attackBonus), 'Add to your d20 to hit'],
            ]"
            :key="label"
            class="tile !flex-row gap-3 px-3 py-1"
          >
            <dd class="order-first min-w-10 text-center text-4xl font-bold text-[#ffd96b]">
              {{ value }}
            </dd>
            <dt class="leading-tight">
              <span class="block text-xl font-semibold">{{ label }}</span>
              <span class="text-base italic">{{ hint }}</span>
            </dt>
          </div>
        </dl>
        <input
          v-model="query"
          type="search"
          class="field max-w-64"
          placeholder="Search spells"
          aria-label="Search spells"
        />
      </div>

      <p v-if="!levels.length">{{ query ? 'No spells match.' : 'No spells yet.' }}</p>

      <section v-for="group in levels" :key="group.level">
        <div class="strip flex min-h-10 flex-wrap items-center justify-between gap-x-3">
          <h2 class="font-gothic text-xl font-semibold">
            {{ group.level ? `Level ${group.level}` : 'Cantrips' }}
          </h2>
          <div v-if="group.slot?.max" class="flex items-center gap-1">
            <span class="mr-1.5 text-base"
              >{{ group.slot.max - group.slot.used }} of {{ group.slot.max }} slots left</span
            >
            <button
              v-for="n in group.slot.max"
              :key="n"
              type="button"
              class="p-0.5"
              :aria-label="
                n <= group.slot.max - group.slot.used
                  ? `Use a level ${group.level} slot`
                  : `Restore a level ${group.level} slot`
              "
              @click="useSlots(group.level, n <= group.slot.max - group.slot.used ? 1 : -1)"
            >
              <span
                class="bezant"
                :class="{ 'bezant-on': n <= group.slot.max - group.slot.used }"
              />
            </button>
          </div>
        </div>
        <ul class="grid gap-x-6 sm:grid-cols-[repeat(auto-fill,minmax(min(16rem,100%),1fr))]">
          <li
            v-for="spell in group.spells"
            :key="spell.name"
            class="row row-pick flex min-h-11 items-center gap-2 px-2 py-1"
            :class="{ 'row-on': spell === selected }"
          >
            <button
              type="button"
              class="flex-1 self-stretch text-left leading-tight font-semibold"
              :aria-pressed="spell === selected"
              @click="select(spell.name)"
            >
              {{ spell.name }}
            </button>
            <button
              v-if="group.level"
              type="button"
              class="btn py-0"
              :disabled="!group.slot || group.slot.used >= group.slot.max"
              :aria-label="`Cast ${spell.name}`"
              @click="cast(spell)"
            >
              Cast
            </button>
            <button
              type="button"
              class="px-1 opacity-70 hover:text-madder hover:opacity-100"
              :aria-label="`Remove ${spell.name}`"
              @click="remove(spell.name)"
            >
              ✕
            </button>
          </li>
        </ul>
      </section>

      <form class="flex flex-wrap gap-2" @submit.prevent="add">
        <input
          v-model="name"
          class="field flex-[1_1_10rem]"
          required
          placeholder="Spell name"
          aria-label="Spell name"
        />
        <select v-model="level" class="field flex-[1_1_7rem]" aria-label="Spell level">
          <option :value="0">Cantrip</option>
          <option v-for="n in 9" :key="n" :value="n">Level {{ n }}</option>
        </select>
        <button class="btn btn-seal">Add spell</button>
        <p v-if="message" role="status">{{ message }}</p>
      </form>
    </div>

    <DetailLeaf v-if="selected" ref="leaf" :label="selected.name">
      <SpellDetails
        :key="selected.name"
        :character="character"
        :spell="selected"
        @cast="cast(selected)"
      />
    </DetailLeaf>
  </div>
</template>
