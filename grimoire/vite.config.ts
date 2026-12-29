import { createHash } from 'node:crypto'
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath, URL } from 'node:url'

import { defineConfig, type Plugin } from 'vite'
import vue from '@vitejs/plugin-vue'
import tailwindcss from '@tailwindcss/vite'
import vueDevTools from 'vite-plugin-vue-devtools'

/** Writes sw.js with the list of every built file, so the installed app works offline. */
const offline = (): Plugin => ({
  name: 'offline',
  apply: 'build',
  enforce: 'post',
  writeBundle({ dir }) {
    const hash = createHash('sha256')
    const files = readdirSync(dir!, { recursive: true, withFileTypes: true })
      .filter((entry) => entry.isFile() && entry.name !== 'sw.js')
      .map((entry) => `${entry.parentPath}/${entry.name}`)
      .sort()
      .map((path) => {
        hash.update(readFileSync(path))
        return path.slice(dir!.length + 1).replaceAll('\\', '/')
      })
    const worker = readFileSync(new URL('./src/sw.js', import.meta.url), 'utf8')
      .replace('__VERSION__', `grimoire-${hash.digest('hex').slice(0, 12)}`)
      // The page itself is saved under the address of the app
      .replace("['__FILES__']", JSON.stringify(files.map((f) => (f === 'index.html' ? './' : f))))
    writeFileSync(`${dir}/sw.js`, worker)
  },
})

// https://vite.dev/config/
export default defineConfig({
  plugins: [vue(), tailwindcss(), vueDevTools(), offline()],
  // The installed app keeps its characters under this address, so the port must never change.
  preview: { port: 4747, strictPort: true },
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
})
