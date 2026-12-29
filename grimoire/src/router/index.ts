import { createRouter, createWebHistory } from 'vue-router'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    { path: '/', name: 'landing', component: () => import('@/views/CharacterListView.vue') },
    { path: '/character/:id', name: 'character', component: () => import('@/views/CharacterDetailsView.vue') },
  ],
})

export default router
