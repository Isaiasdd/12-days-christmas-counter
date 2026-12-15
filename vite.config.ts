import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  base: './',
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          supabase: ['@supabase/supabase-js'],
        },
      },
    },
  },
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: [
        'logo.png',
        'ranking-bg.jpg',
        'icon-192.png',
        'icon-512.png',
        'apple-touch-icon.png',
        '404.html',
        'backgrounds/fundo_1_thumb.jpg',
        'backgrounds/fundo_2_thumb.jpg',
        'backgrounds/fundo_3_thumb.jpg',
        'backgrounds/fundo_4_thumb.jpg',
        'backgrounds/fundo_5_thumb.jpg',
        'backgrounds/fundo_6_thumb.jpg',
      ],
      manifest: {
        name: 'Echo Box — Árvore de Natal 2026',
        short_name: 'Árvore 2026',
        description:
          'Contador mobile-first e Ranking ao vivo para o treino 12 Days of Christmas (Árvore de Natal) do Echo Box.',
        theme_color: '#09090B',
        background_color: '#09090B',
        display: 'standalone',
        orientation: 'any',
        start_url: './',
        scope: './',
        icons: [
          {
            src: 'icon-192.png',
            sizes: '192x192',
            type: 'image/png',
            purpose: 'any maskable',
          },
          {
            src: 'icon-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any maskable',
          },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,ico,png,jpg,jpeg,svg,woff2}'],
      },
    }),
  ],
});
