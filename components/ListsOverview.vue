<script setup lang="ts">
import { computed, ref } from 'vue'
import type { List } from '~/types/list'
import SwipeRow from './SwipeRow.vue'

const props = defineProps<{
  lists: List[]
}>()

const emit = defineEmits<{
  open: [id: string]
  delete: [id: string]
  add: []
}>()

const query = ref('')

const filtered = computed(() => {
  const q = query.value.trim().toLowerCase()
  if (!q) return props.lists
  return props.lists.filter(l =>
    l.name.toLowerCase().includes(q) ||
    l.items.some(it => it.text.toLowerCase().includes(q))
  )
})

function remainingCount(list: List): number {
  return list.items.filter(it => !it.done).length
}

function confirmDelete(list: List) {
  if (window.confirm(`Delete "${list.name}"?`)) emit('delete', list.id)
}
</script>

<template>
  <div class="relative flex h-full w-full flex-col bg-(--bg) text-(--ink) font-sans antialiased">
    <header class="px-5 pb-3.5 pt-2">
      <div class="mb-3 flex items-baseline justify-between">
        <h1 class="m-0 font-display text-3xl font-medium leading-none tracking-tight">
          Lists
        </h1>
        <span class="font-mono text-[11px] text-(--ink-faint)">
          <slot name="user-meta">me@example.com</slot>
        </span>
      </div>

      <label class="flex items-center gap-2 rounded-[10px] bg-(--surface) px-3 py-2 shadow-card-sm">
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" class="text-(--ink-faint) shrink-0">
          <circle cx="11" cy="11" r="7"/>
          <path d="M20 20l-3.5-3.5"/>
        </svg>
        <input
          v-model="query"
          type="text"
          placeholder="Search lists & items"
          class="min-w-0 flex-1 appearance-none border-0 bg-transparent text-sm text-(--ink) outline-none placeholder:text-(--ink-faint)"
        />
      </label>
    </header>

    <slot name="banner" />

    <div class="scrollbar-hide animate-screen-in flex-1 overflow-auto pb-24">
      <div class="px-5 pt-1">
        <SwipeRow
          v-for="l in filtered"
          :key="l.id"
          @open="emit('open', l.id)"
          @delete="confirmDelete(l)"
        >
          <div class="flex cursor-default items-baseline gap-2 py-3.5">
            <span class="min-w-0 shrink truncate font-display text-base font-medium text-(--ink)">
              {{ l.name }}
            </span>
            <span
              class="relative -top-[3px] min-w-[12px] flex-1 border-b-[1.5px] border-dotted border-(--line-strong)"
              aria-hidden="true"
            />
            <span
              class="shrink-0 whitespace-nowrap font-mono text-xs tabular-nums"
              :class="remainingCount(l) > 0 ? 'text-(--ink-muted)' : 'text-(--ink-faint)'"
            >
              {{ remainingCount(l) > 0 ? `${remainingCount(l)} open` : '—' }}
            </span>
          </div>
        </SwipeRow>

        <div
          v-if="filtered.length === 0"
          class="py-10 text-center text-sm text-(--ink-faint)"
        >
          {{ lists.length === 0 ? 'Create your first list' : 'No matches' }}
        </div>
      </div>
    </div>

    <button
      type="button"
      aria-label="Add list"
      class="absolute bottom-7 right-[18px] inline-flex h-[54px] w-[54px] cursor-default items-center justify-center rounded-full border-0 bg-(--ink) text-(--bg) shadow-[0_8px_24px_rgb(0_0_0/0.18),_0_2px_6px_rgb(0_0_0/0.12)]"
      @click="emit('add')"
    >
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <path d="M12 5v14M5 12h14"/>
      </svg>
    </button>
  </div>
</template>
