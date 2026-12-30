import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { viteSingleFile } from 'vite-plugin-singlefile'
import { standaloneTemplatePlugin } from './vitePlugins/standaloneTemplatePlugin.ts'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), viteSingleFile(), standaloneTemplatePlugin()],
  worker: { format: 'es' },
})
