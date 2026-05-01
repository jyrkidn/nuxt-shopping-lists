<template>
  <main data-theme="warm" class="h-dvh bg-(--bg) text-(--ink) px-5 py-5 font-sans">
    <h1 class="font-display text-3xl font-medium leading-none tracking-tight">Lists</h1>
    <p class="mt-4 text-sm text-(--ink-muted)">{{ error.message }}</p>
    <button
      type="button"
      class="mt-6 cursor-default rounded-[10px] bg-(--ink) px-4 py-2 text-sm text-(--bg)"
      @click="handleError"
    >
      Back to lists
    </button>
  </main>
</template>

<script setup>
defineProps({
  error: { type: Object, required: true },
})

useHead({
  title: 'Shopping List',
})

function handleError() {
  return clearError({ redirect: '/' })
}
</script>
