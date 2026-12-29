<script setup lang="ts">
import { storeToRefs } from 'pinia'
import { describeRoll } from '@/lib/describeRoll'
import { useRollStore } from '@/stores/rolls'

const { history } = storeToRefs(useRollStore())
</script>

<template>
  <div class="mb-2 flex items-center justify-between">
    <h2 class="font-gothic text-3xl font-semibold gilt">Rolls</h2>
    <button v-if="history.length" type="button" class="btn" @click="history = []">Clear</button>
  </div>
  <p v-if="!history.length">Your rolls appear here until you close the page.</p>
  <ul>
    <li
      v-for="roll in history"
      :key="roll.id"
      class="flex items-center gap-3 border-b border-[#96afe1]/30 py-1.5"
    >
      <span class="min-w-0 flex-1 leading-tight">
        <span class="block font-semibold">{{ roll.label }}</span>
        <span class="text-base break-words opacity-85">{{ describeRoll(roll) }}</span>
      </span>
      <span class="text-3xl font-bold text-[#ffd96b]">{{ roll.total }}</span>
    </li>
  </ul>
</template>
