import { createRouter, createWebHistory } from 'vue-router'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    { path: '/', name: 'landing', component: () => import('@/views/CharacterListView.vue') },
    {
      path: '/character/:id',
      name: 'character',
      component: () => import('@/views/CharacterDetailsView.vue'),
    },
    {
      path: '/compendium/:kind?/:id?',
      name: 'compendium',
      component: () => import('@/views/CompendiumView.vue'),
    },
    { path: '/dice', name: 'dice', component: () => import('@/views/DiceView.vue') },
  ],
})

export default router
