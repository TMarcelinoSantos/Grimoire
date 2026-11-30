<script setup lang="ts">
import Lightfall from '@/components/Lightfall/Lightfall.vue'

</script>

<template>
  <!-- Background -->
  <div class="fixed inset-0 bg-black">
    <Lightfall
      :colors="['#ffffff']"
      background-color="#94a3b8"
      :speed="0.3"
      :streak-count="2"
      :streak-width="0.8"
      :twinkle="0.3"
      :background-glow="0.1"
      :head-glow="0.6"
      :bloom="0.35"
      :mouse-interaction="false"
      :hold-to-warp="false"
      :intro="true"
      :streak-length="1"
      :density="0.6"
      :glow="1"
      :depth="0.5"
      :zoom="3"
      :mouse-strength="0.4"
      :mouse-radius="0.45"
      :lens="0.5"
      :fade="0"
      :light-mode="false"
    />
  </div>

  <main class="relative z-10 min-h-screen text-white">
    <RouterView />
  </main>
</template>
