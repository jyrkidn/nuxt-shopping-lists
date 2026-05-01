<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import type { ListItem } from '~/types/list'

const props = withDefaults(defineProps<{
  item: ListItem
  density?: 'compact' | 'regular' | 'comfy'
}>(), {
  density: 'regular',
})

const emit = defineEmits<{
  toggle: [id: string]
  delete: [id: string]
  change: [id: string, text: string]
}>()

const text = ref(props.item.text)
const popping = ref(false)

watch(() => props.item.text, (v) => { text.value = v })

const padY = computed(() =>
  props.density === 'compact' ? 8 : props.density === 'comfy' ? 16 : 12
)

function handleToggle() {
  if (!props.item.done) {
    popping.value = true
    setTimeout(() => { popping.value = false }, 320)
  }
  emit('toggle', props.item.id)
}

function commitText() {
  if (text.value !== props.item.text) emit('change', props.item.id, text.value)
}
</script>

<template>
  <div
    class="row group flex cursor-default items-center gap-3 border-b border-(--line) bg-(--bg) px-1"
    :style="{ paddingTop: `${padY}px`, paddingBottom: `${padY}px` }"
  >
    <span
      class="sort-handle flex shrink-0 cursor-grab text-(--ink-faint) opacity-0 transition-opacity touch-none"
      :class="!item.done && 'group-hover:opacity-45'"
      aria-hidden="true"
    >
      <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
        <circle cx="9"  cy="6"  r="1.4"/>
        <circle cx="15" cy="6"  r="1.4"/>
        <circle cx="9"  cy="12" r="1.4"/>
        <circle cx="15" cy="12" r="1.4"/>
        <circle cx="9"  cy="18" r="1.4"/>
        <circle cx="15" cy="18" r="1.4"/>
      </svg>
    </span>

    <button
      type="button"
      :aria-label="item.done ? 'Mark incomplete' : 'Mark complete'"
      class="inline-flex h-[22px] w-[22px] shrink-0 cursor-default items-center justify-center rounded-full border-0 p-0 transition-[background,box-shadow] duration-200"
      :class="[
        item.done
          ? 'bg-(--ink) text-(--bg) shadow-[inset_0_0_0_1.5px_var(--ink)]'
          : 'bg-transparent text-transparent shadow-[inset_0_0_0_1.5px_var(--line-strong)]',
        popping && 'animate-check-pop',
      ]"
      @click="handleToggle"
    >
      <svg v-if="item.done" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
        <path d="M4 12.5l5 5L20 6.5"/>
      </svg>
    </button>

    <input
      v-model="text"
      type="text"
      class="min-w-0 flex-1 appearance-none border-0 bg-transparent px-0 py-1 text-base text-(--ink) outline-none transition-opacity duration-200"
      :class="item.done && 'line-through decoration-(--ink-faint) decoration-1 opacity-45'"
      @blur="commitText"
      @keydown.enter="($event.currentTarget as HTMLInputElement).blur()"
    />

    <button
      type="button"
      aria-label="Delete"
      class="inline-flex cursor-default rounded-md border-0 bg-transparent p-1.5 text-(--ink-faint) opacity-55"
      @click="emit('delete', item.id)"
    >
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
        <path d="M4 7h16M9 7V5a2 2 0 012-2h2a2 2 0 012 2v2M6 7l1 12a2 2 0 002 2h6a2 2 0 002-2l1-12"/>
      </svg>
    </button>
  </div>
</template>

<style scoped>
@keyframes check-pop {
  0%   { transform: scale(1); }
  40%  { transform: scale(1.18); }
  100% { transform: scale(1); }
}
.animate-check-pop {
  animation: check-pop 0.32s cubic-bezier(.2, .7, .3, 1);
}
</style>
