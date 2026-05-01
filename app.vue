<template>
  <div data-theme="warm" class="h-dvh bg-(--bg) text-(--ink)">
    <NuxtPage />
  </div>
</template>

<script setup>
useHead({
  titleTemplate: (title) => (title ? `${title} · Lists` : 'Lists'),
  htmlAttrs: { lang: 'en' },
  meta: [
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
  link: [
    { rel: 'icon', type: 'image/svg+xml', href: '/logo/favicon.svg' },
    { rel: 'icon', type: 'image/png', sizes: '32x32', href: '/logo/favicon-32.png' },
    { rel: 'icon', type: 'image/png', sizes: '16x16', href: '/logo/favicon-16.png' },
    { rel: 'apple-touch-icon', sizes: '180x180', href: '/logo/apple-touch-icon.png' },
    { rel: 'preconnect', href: 'https://fonts.googleapis.com' },
    { rel: 'preconnect', href: 'https://fonts.gstatic.com', crossorigin: '' },
    { rel: 'stylesheet', href: 'https://fonts.googleapis.com/css2?family=Geist:wght@400;500;600&family=JetBrains+Mono:wght@400;500&display=swap' },
  ],
})
</script>
