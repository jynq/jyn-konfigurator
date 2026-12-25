/// <reference types="vitest/config" />
import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'
import { languageFromPath, messages } from './src/i18n/index.ts'

const localizedHead = (): Plugin => ({
  name: 'localized-head',
  transformIndexHtml: {
    order: 'pre',
    handler: (_html, context) => {
      const { title, description } = messages[languageFromPath(context.path)].meta
      return [
        { tag: 'title', children: title, injectTo: 'head' },
        { tag: 'meta', attrs: { name: 'description', content: description }, injectTo: 'head' },
        { tag: 'meta', attrs: { property: 'og:title', content: title }, injectTo: 'head' },
        { tag: 'meta', attrs: { property: 'og:description', content: description }, injectTo: 'head' },
      ]
    },
  },
})

export default defineConfig({
  base: './',
  plugins: [react(), localizedHead()],
  build: { rolldownOptions: { input: ['index.html', 'en/index.html'] } },
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    css: { modules: { classNameStrategy: 'non-scoped' } },
  },
})
