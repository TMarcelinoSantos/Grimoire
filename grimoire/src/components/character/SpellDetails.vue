<script setup lang="ts">
import { computed, ref } from 'vue'
import type { Character, Spell } from '@/data/characters'
import { diceAt, fmt, spellAttack, spellMod } from '@/lib/rules'
import { findSpell, type SrdSpell } from '@/lib/srd'
import { useCharacterStore } from '@/stores/characters'
import { useRollStore } from '@/stores/rolls'

const props = defineProps<{ character: Character; spell: Spell }>()
defineEmits<{ cast: [] }>()
const store = useCharacterStore()
const rolls = useRollStore()

const srd = ref<SrdSpell>()
const status = ref('Loading…')
findSpell(props.spell.name)
  .then((found) => {
    srd.value = found
    status.value = found ? '' : 'This spell is not in the free rules. Write its details below.'
  })
  .catch(() => (status.value = 'Could not load the spell details.'))

const ORDINALS = ['', '1st', '2nd', '3rd', '4th', '5th', '6th', '7th', '8th', '9th']

/** Only the figures this spell uses, with this character's numbers filled in. */
const figures = computed(() => {
  const s = srd.value
  if (!s) return []
  const { character, spell } = props
  const attack = spellAttack(character)
  const dice = (table?: Record<string, string>) =>
    table && diceAt(table, spell.level || character.level, spellMod(character))
  const damage = dice(s.damage)
  return [
    ['To hit', s.attack && attack !== undefined && fmt(attack)],
    [
      'Enemy save',
      s.save &&
        (attack === undefined ? s.save.toUpperCase() : `${s.save.toUpperCase()}, DC ${8 + attack}`),
    ],
    ['Damage', damage && `${damage} ${s.damageType?.toLowerCase() ?? ''}`],
    ['Healing', dice(s.heal)],
    ['Casting time', s.time],
    ['Range', s.range],
    ['Duration', s.concentration ? `${s.duration}, concentration` : s.duration],
    ['Components', s.components],
  ].filter((row): row is [string, string] => !!row[1])
})

const ROLLABLE = ['To hit', 'Damage', 'Healing']
function roll(label: string, value: string) {
  const title = `${props.spell.name}: ${label.toLowerCase()}`
  if (label === 'To hit') rolls.check(title, Number(value))
  else rolls.dice(title, value)
}

const slot = computed(() => props.character.slots[props.spell.level - 1])
const slotsLeft = computed(() => (slot.value ? slot.value.max - slot.value.used : 0))

function setNotes(event: Event) {
  const { name } = props.spell
  store.update(props.character.id, (c) => {
    const spell = c.spells.find((s) => s.name === name)
    if (spell) spell.notes = (event.target as HTMLTextAreaElement).value
  })
}
</script>

<template>
  <div class="flex flex-col gap-3 text-lg leading-snug">
    <header>
      <h2 class="font-gothic text-3xl leading-none font-semibold gilt">{{ spell.name }}</h2>
      <p class="mt-1 italic">
        {{ spell.level ? `${ORDINALS[spell.level]}-level` : 'Cantrip' }}
        <template v-if="srd"
          >{{ srd.school.toLowerCase() }}<template v-if="srd.ritual"> (ritual)</template></template
        >
      </p>
    </header>

    <div v-if="spell.level">
      <button
        type="button"
        class="btn btn-seal w-full text-xl"
        :disabled="!slotsLeft"
        @click="$emit('cast')"
      >
        Cast, uses 1 slot
      </button>
      <p class="mt-1 text-center text-base">{{ slotsLeft }} of {{ slot?.max ?? 0 }} slots left</p>
    </div>

    <p v-if="status" role="status">{{ status }}</p>
    <template v-if="srd">
      <dl class="figures">
        <div v-for="[label, value] in figures" :key="label">
          <dt>{{ label }}</dt>
          <dd>
            <button
              v-if="ROLLABLE.includes(label)"
              type="button"
              class="btn"
              @click="roll(label, value)"
            >
              {{ value }}
            </button>
            <template v-else>{{ value }}</template>
          </dd>
        </div>
      </dl>
      <p v-if="srd.material" class="text-base italic">Material: {{ srd.material }}</p>
      <p class="whitespace-pre-line">{{ srd.desc }}</p>
      <p v-if="srd.higher" class="whitespace-pre-line">
        <strong class="text-[#ffd96b]">At higher levels.</strong> {{ srd.higher }}
      </p>
    </template>

    <label>
      <span class="font-semibold">Your notes</span>
      <textarea
        class="field field-sizing-content mt-1 min-h-16"
        :value="spell.notes"
        @change="setNotes"
      />
    </label>
    <p v-if="srd" class="text-sm opacity-75">
      Rules text: SRD 5.1, Wizards of the Coast, CC BY 4.0
    </p>
  </div>
</template>
