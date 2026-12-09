import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';
import { viteSingleFile } from 'vite-plugin-singlefile';

export default defineConfig(({ mode }) => ({
  base: './',
  build: mode === 'single' ? { outDir: 'dist-single' } : {},
  plugins: mode === 'single'
    ? [viteSingleFile()]
    : [VitePWA({
        registerType: 'autoUpdate',
        includeAssets: ['icon.svg'],
        manifest: {
          name: 'Diamond Deal',
          short_name: 'Diamond Deal',
          description: 'A baseball roguelike deckbuilder. Draft a team, play nine innings, chase the title.',
          orientation: 'portrait',
          display: 'standalone',
          theme_color: '#1d2b53',
          background_color: '#8fd3f4',
          icons: [{ src: 'icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any maskable' }],
        },
        workbox: { globPatterns: ['**/*.{js,css,html,svg,woff,woff2}'] },
      })],
  test: { include: ['tests/**/*.test.ts'] },
} as any));
