import './style.css'
import { createApp } from 'vue'
import { createPinia } from 'pinia'

import App from './App.vue'
import router from './router'

const app = createApp(App)

app.use(createPinia())
app.use(router)

app.mount('#app')

if (import.meta.env.PROD) {
  navigator.serviceWorker
    ?.register(`${import.meta.env.BASE_URL}sw.js`)
    .catch((error) => console.error('The app could not be saved for offline use', error))
  // Installed: ask the browser never to clear the characters to free space
  if (window.matchMedia('(display-mode: standalone)').matches) navigator.storage?.persist?.()
}
