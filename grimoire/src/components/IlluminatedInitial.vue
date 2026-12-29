<script setup lang="ts">
import { initial } from '@/lib/art'

defineProps<{ text: string }>()
</script>

<template>
  <!-- Decorative: the full word is always written next to it. -->
  <img v-if="initial(text)" :src="initial(text)" alt="" class="drop-shadow-[0_4px_6px_rgb(0_0_0/0.55)]" />
</template>
