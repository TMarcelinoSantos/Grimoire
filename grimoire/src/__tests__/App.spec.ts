import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import { createMemoryHistory, createRouter } from 'vue-router'
import App from '../App.vue'

describe('App', () => {
  it.each([
    ['/character/grog', 'Characters'],
    ['/compendium/spells/fireball', 'Compendium'],
    ['/dice', 'Dice'],
  ])('on %s marks %s as the current page', async (path, label) => {
    const page = { template: '<p>page</p>' }
    const router = createRouter({
      history: createMemoryHistory(),
      routes: ['/', '/character/:id', '/compendium/:kind?/:id?', '/dice'].map((path) => ({ path, component: page })),
    })
    await router.push(path)
    const wrapper = mount(App, { global: { plugins: [router] } })
    expect(wrapper.find('nav [aria-current="page"]').text()).toBe(label)
  })
})
