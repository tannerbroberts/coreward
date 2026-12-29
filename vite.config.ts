import { defineConfig, type Plugin } from 'vite'

const precacheList = (): Plugin => ({
  name: 'precache-list',
  generateBundle(_, bundle) {
    const files = ['/', '/manifest.webmanifest', '/icon.svg', ...Object.keys(bundle).filter((file) => file.startsWith('assets/')).map((file) => `/${file}`)]
    this.emitFile({ type: 'asset', fileName: 'precache.json', source: JSON.stringify(files) })
  },
})

export default defineConfig({
  build: { target: 'es2022', chunkSizeWarningLimit: 900 },
  plugins: [precacheList()],
})
