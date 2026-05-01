<script setup lang="ts">
defineProps<{
  isIos: boolean
  canPrompt: boolean
}>()

const emit = defineEmits<{
  install: []
  dismiss: []
}>()
</script>

<template>
  <div class="mx-5 mb-2 flex items-center gap-3 rounded-[12px] border border-(--line) bg-(--surface) px-3 py-2.5 shadow-card-sm">
    <div class="min-w-0 flex-1">
      <p class="m-0 font-mono text-[10px] uppercase tracking-[0.04em] text-(--ink-faint)">
        Install
      </p>
      <p v-if="isIos" class="mt-0.5 flex items-center gap-1 text-[13px] leading-tight text-(--ink)">
        Tap
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-label="Share">
          <path d="M12 3v13"/>
          <path d="M8 7l4-4 4 4"/>
          <path d="M5 12v7a2 2 0 002 2h10a2 2 0 002-2v-7"/>
        </svg>
        then
        <strong class="font-medium">Add to Home Screen</strong>
      </p>
      <p v-else class="mt-0.5 text-[13px] leading-tight text-(--ink)">
        Add Lists to your home screen
      </p>
    </div>

    <button
      v-if="canPrompt"
      type="button"
      class="cursor-default shrink-0 rounded-[8px] border-0 bg-(--ink) px-3 py-1.5 text-[12px] font-medium text-(--bg)"
      @click="emit('install')"
    >
      Install
    </button>

    <button
      type="button"
      aria-label="Dismiss"
      class="cursor-default shrink-0 rounded-md border-0 bg-transparent p-1 text-(--ink-faint) hover:text-(--ink-muted)"
      @click="emit('dismiss')"
    >
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round">
        <path d="M6 6l12 12M6 18L18 6"/>
      </svg>
    </button>
  </div>
</template>
