<template>
  <div data-theme="warm" class="h-dvh bg-(--bg) text-(--ink)">
    <NuxtPage />
  </div>
</template>

<script setup>
useHead({
  title: 'Shopping List',
  link: [
    { rel: 'preconnect', href: 'https://fonts.googleapis.com' },
    { rel: 'preconnect', href: 'https://fonts.gstatic.com', crossorigin: '' },
    { rel: 'stylesheet', href: 'https://fonts.googleapis.com/css2?family=Geist:wght@400;500;600&family=JetBrains+Mono:wght@400;500&display=swap' },
  ],
})
</script>
