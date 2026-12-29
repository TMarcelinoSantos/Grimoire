<script setup lang="ts">
import { ref } from 'vue'
import { useRoute } from 'vue-router'
import logo from '@/assets/logo.svg'

const LINKS = [
  { label: 'Characters', href: '/' },
  { label: 'Compendium', href: '/compendium' },
  { label: 'Dice', href: '/dice' },
]

const route = useRoute()
const isActive = (href: string) =>
  href === '/'
    ? route.path === '/' || route.path.startsWith('/character')
    : route.path.startsWith(href)

/** Chrome and Edge offer this when the app can be installed and is not yet. */
type InstallPrompt = Event & { prompt: () => Promise<void> }
const installer = ref<InstallPrompt>()
window.addEventListener('beforeinstallprompt', (event) => {
  event.preventDefault()
  installer.value = event as InstallPrompt
})
window.addEventListener('appinstalled', () => (installer.value = undefined))
</script>

<template>
  <!-- A dark scriptorium wall lit by a candle from above -->
  <div class="wall fixed inset-0" aria-hidden="true"><div class="candle absolute inset-0" /></div>

  <div class="relative flex min-h-screen flex-col">
    <header
      class="flex h-12 shrink-0 items-center justify-between gap-4 border-b border-[#4d3714] bg-black/85 px-4 sm:px-8"
    >
      <RouterLink to="/" class="flex items-center gap-2 font-gothic text-2xl gilt">
        <img :src="logo" alt="" class="size-7" />
        <span class="max-sm:sr-only">Grimoire</span>
      </RouterLink>
      <nav aria-label="Main" class="flex gap-5 font-gothic text-xl sm:gap-10 sm:text-2xl">
        <RouterLink
          v-for="link in LINKS"
          :key="link.href"
          :to="link.href"
          class="relative transition-colors hover:text-vellum"
          :class="isActive(link.href) ? 'nav-on text-vellum' : 'text-[#b8924a]'"
          :aria-current="isActive(link.href) ? 'page' : undefined"
        >
          {{ link.label }}
        </RouterLink>
      </nav>
      <span class="w-28 text-right max-sm:hidden">
        <button v-if="installer" type="button" class="btn" @click="installer.prompt()">Install app</button>
      </span>
    </header>

    <main class="flex flex-1 flex-col">
      <RouterView />
    </main>
  </div>
</template>

<style scoped>
.wall {
  background:
    radial-gradient(ellipse at 50% 20%, transparent, rgb(0 0 0 / 0.8) 80%),
    url('@/assets/carved/wall.webp') 0 0 / 32rem;
}
.candle {
  background: radial-gradient(ellipse 55% 45% at 50% 0%, rgb(255 168 66 / 0.3), transparent);
  animation: flicker 5s ease-in-out infinite;
}
@keyframes flicker {
  0%,
  100% {
    opacity: 0.8;
  }
  22% {
    opacity: 1;
  }
  38% {
    opacity: 0.72;
  }
  61% {
    opacity: 0.95;
  }
  79% {
    opacity: 0.78;
  }
}
@media (prefers-reduced-motion: reduce) {
  .candle {
    animation: none;
  }
}
.nav-on::after {
  content: '';
  position: absolute;
  bottom: -0.2rem;
  left: 50%;
  width: 0.45rem;
  height: 0.45rem;
  background: var(--color-gold);
  transform: translateX(-50%) rotate(45deg);
}
</style>
