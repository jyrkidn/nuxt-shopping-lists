// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  compatibilityDate: '2026-05-01',

  ssr: false,

  // Always build a plain static SPA. Without this, Nitro detects Cloudflare's
  // build environment (Workers Builds) and switches to the cloudflare-module
  // preset, which writes its own Wrangler config and replaces our Worker.
  nitro: { preset: 'static' },

  experimental: {
    // Required with Nuxt 4 + Vite 7: without this, the dev server's
    // vite:serverCreated hook never fires with isServer=true, so the
    // vite-node IPC socket env var is never set and SSR rendering fails.
    viteEnvironmentApi: true,
  },

  modules: [
    '@pinia/nuxt',
    '@vite-pwa/nuxt',
  ],

  pwa: {
    registerType: 'autoUpdate',
    injectRegister: 'auto',
    devOptions: { enabled: false },
    manifest: {
      id: '/',
      name: 'Lists',
      short_name: 'Lists',
      description: 'Shared shopping lists.',
      theme_color: '#1a1814',
      background_color: '#fef2f2',
      display: 'standalone',
      display_override: ['standalone', 'minimal-ui'],
      orientation: 'portrait',
      start_url: '/',
      scope: '/',
      lang: 'en',
      categories: ['productivity', 'lifestyle'],
      icons: [
        { src: '/logo/icon-192.png', sizes: '192x192', type: 'image/png' },
        { src: '/logo/icon-512.png', sizes: '512x512', type: 'image/png' },
      ],
    },
    workbox: {
      navigateFallback: '/',
      navigateFallbackDenylist: [/^\/api\//, /^\/ws$/],
      globPatterns: ['**/*.{js,css,html,svg,png,ico,woff2}'],
      cleanupOutdatedCaches: true,
      clientsClaim: true,
      skipWaiting: true,
    },
  },

  app: {
    head: {
      titleTemplate: '%s · Lists',
      htmlAttrs: { lang: 'en' },
      link: [
        { rel: 'manifest', href: '/manifest.webmanifest' },
        { rel: 'icon', type: 'image/svg+xml', href: '/logo/favicon.svg' },
        { rel: 'icon', type: 'image/png', sizes: '32x32', href: '/logo/favicon-32.png' },
        { rel: 'icon', type: 'image/png', sizes: '16x16', href: '/logo/favicon-16.png' },
        { rel: 'apple-touch-icon', sizes: '180x180', href: '/logo/apple-touch-icon.png' },
        { rel: 'preconnect', href: 'https://fonts.googleapis.com' },
        { rel: 'preconnect', href: 'https://fonts.gstatic.com', crossorigin: '' },
        { rel: 'stylesheet', href: 'https://fonts.googleapis.com/css2?family=Geist:wght@400;500;600&family=JetBrains+Mono:wght@400;500&display=swap' },
      ],
      meta: [
        { name: 'theme-color', content: '#1a1814' },
        { name: 'apple-mobile-web-app-capable', content: 'yes' },
        { name: 'apple-mobile-web-app-status-bar-style', content: 'default' },
        { name: 'apple-mobile-web-app-title', content: 'Lists' },
        { name: 'mobile-web-app-capable', content: 'yes' },
        { property: 'og:title', content: 'Lists' },
        { property: 'og:description', content: 'Shopping & todo, kept simple.' },
        { property: 'og:image', content: '/logo/og-image.png' },
        { property: 'og:type', content: 'website' },
        { name: 'twitter:card', content: 'summary_large_image' },
        { name: 'twitter:image', content: '/logo/og-image.png' },
      ],
    },
  },

  css: ['~/assets/css/main.css'],

  postcss: {
    plugins: {
      '@tailwindcss/postcss': {},
      autoprefixer: {},
    },
  },

  runtimeConfig: {
    public: {
      // Empty means same origin (production).
      wsUrl: '',
    },
  },

  // In development the Worker runs separately (`npm run dev:worker`, port
  // 8787). API calls are proxied to it; the WebSocket connects to it directly
  // because the dev proxy doesn't forward upgrades. The session cookie is
  // shared since cookies don't depend on the port.
  $development: {
    runtimeConfig: { public: { wsUrl: 'ws://localhost:8787/ws' } },
    nitro: {
      devProxy: {
        '/api': { target: 'http://localhost:8787/api', changeOrigin: false },
      },
    },
  },
})
