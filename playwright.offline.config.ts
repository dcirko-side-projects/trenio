import { defineConfig } from '@playwright/test'
import connected from './playwright.connected.config'

export default defineConfig({
  ...connected,
  grepInvert: undefined,
  grep: /offline build/,
  outputDir: './test-results/offline',
  webServer: {
    ...connected.webServer,
    command: 'npx --offline vite build --outDir .local/offline-test/dist && node scripts/build-shell.mjs .local/offline-test && npx --offline vite preview --outDir .local/offline-test/dist --host 127.0.0.1 --port 4186 --strictPort',
  },
})
