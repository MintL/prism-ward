import { defineConfig } from 'vite'
import { grillmeSession } from './skills/grillme/scripts/vite-session.mjs'

export default defineConfig({
  plugins: [grillmeSession('docs/grillme-ice-earth.html')]
})
