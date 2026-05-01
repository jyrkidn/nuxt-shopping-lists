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
  ],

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
