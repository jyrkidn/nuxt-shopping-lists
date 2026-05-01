// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  compatibilityDate: '2026-05-01',

  ssr: false,

  experimental: {
    // Required with Nuxt 4 + Vite 7: without this, the dev server's
    // vite:serverCreated hook never fires with isServer=true, so the
    // vite-node IPC socket env var is never set and SSR rendering fails.
    viteEnvironmentApi: true,
  },

  modules: [
    // ... other modules
    'nuxt-vuefire',
    '@pinia/nuxt',
    '@vite-pwa/nuxt',
  ],

  pwa: {
    registerType: 'autoUpdate',
    devOptions: { enabled: false },
    manifest: {
      name: 'Lists',
      short_name: 'Lists',
      description: 'Shared shopping lists.',
      theme_color: '#1a1814',
      background_color: '#fef2f2',
      display: 'standalone',
      orientation: 'portrait',
      start_url: '/',
      scope: '/',
      lang: 'en',
      icons: [
        { src: '/logo/icon-192.png', sizes: '192x192', type: 'image/png' },
        { src: '/logo/icon-512.png', sizes: '512x512', type: 'image/png' },
      ],
    },
    workbox: {
      navigateFallback: '/',
      globPatterns: ['**/*.{js,css,html,svg,png,ico,woff2}'],
    },
  },

  css: ['~/assets/css/main.css'],

  postcss: {
    plugins: {
      '@tailwindcss/postcss': {},
      autoprefixer: {},
    },
  },

  // Public keys that are exposed to the client
  vuefire: {
    auth: true,
    config: {
      apiKey: process.env.NUXT_PUBLIC_FIREBASE_APIKEY,
      authDomain: process.env.NUXT_PUBLIC_FIREBASE_AUTHDOMAIN,
      databaseURL: process.env.NUXT_PUBLIC_FIREBASE_DATABASEURL,
      projectId: process.env.NUXT_PUBLIC_FIREBASE_PROJECTID,
      storageBucket: process.env.NUXT_PUBLIC_FIREBASE_STORAGEBUCKET,
      messagingSenderId: process.env.NUXT_PUBLIC_FIREBASE_MESSAGINGSENDERID,
      appId: process.env.NUXT_PUBLIC_FIREBASE_APPID,
    }
  }
})
