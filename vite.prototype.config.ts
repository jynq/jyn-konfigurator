import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { viteSingleFile } from 'vite-plugin-singlefile'

export default defineConfig({
  mode: 'prototype',
  base: './',
  plugins: [
    react(),
    viteSingleFile(),
    {
      name: 'prototype-head',
      transformIndexHtml: () => [
        { tag: 'title', children: 'Regał: kierunki wyglądu', injectTo: 'head-prepend' },
        {
          tag: 'meta',
          attrs: {
            name: 'claude:search',
            content:
              'Interactive prototype of a made-to-measure shelf configurator in four visual directions: a 3D room with a rotatable shelf that comes apart, a furnished illustrated room, a rotatable 3D studio and a hand-drawn notebook sketch. Change size, material and layout and watch the shelf and price react. Polish and English.',
          },
          injectTo: 'head-prepend',
        },
      ],
    },
  ],
  build: { outDir: 'dist-prototype', rolldownOptions: { input: 'index.html' } },
})
