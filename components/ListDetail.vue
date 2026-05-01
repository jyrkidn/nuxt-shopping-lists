<script setup lang="ts">
import { computed, nextTick, onMounted, onUnmounted, ref, watch } from 'vue'
import { Sortable } from 'sortablejs-vue3'
import type { List, ListItem } from '~/types/list'
import ListRow from './ListRow.vue'

const props = defineProps<{
  list: List
}>()

const emit = defineEmits<{
  back: []
  rename: [id: string, name: string]
  delete: [id: string]
  add: [id: string, text: string]
  toggle: [id: string, itemId: string]
  change: [id: string, itemId: string, text: string]
  remove: [id: string, itemId: string]
  reorder: [id: string, items: ListItem[]]
}>()

const draft = ref('')
const inputRef = ref<HTMLInputElement | null>(null)

const menuOpen = ref(false)
const menuRef = ref<HTMLElement | null>(null)

const renaming = ref(false)
const nameDraft = ref(props.list.name)

watch(() => [props.list.id, props.list.name], () => {
  nameDraft.value = props.list.name
})

const remaining = computed(() => props.list.items.filter(i => !i.done))
const completed = computed(() => props.list.items.filter(i => i.done))

const sortableOptions = {
  handle: '.sort-handle',
  animation: 150,
  ghostClass: 'sort-ghost',
  forceFallback: true,
}

function onDocMouseDown(e: MouseEvent) {
  if (menuRef.value && !menuRef.value.contains(e.target as Node)) menuOpen.value = false
}
onMounted(() => document.addEventListener('mousedown', onDocMouseDown))
onUnmounted(() => document.removeEventListener('mousedown', onDocMouseDown))

function confirmDelete() {
  menuOpen.value = false
  if (window.confirm(`Delete "${props.list.name}"? This can't be undone.`)) {
    emit('delete', props.list.id)
  }
}

function startRename() { renaming.value = true; nameDraft.value = props.list.name }
function commitRename() {
  const next = nameDraft.value.trim()
  renaming.value = false
  if (next && next !== props.list.name) emit('rename', props.list.id, next)
  else nameDraft.value = props.list.name
}

async function addItem() {
  const text = draft.value.trim()
  if (!text) return
  emit('add', props.list.id, text)
  draft.value = ''
  await nextTick()
  inputRef.value?.focus()
}

function toggleItem(itemId: string) { emit('toggle', props.list.id, itemId) }
function changeItem(itemId: string, text: string) { emit('change', props.list.id, itemId, text) }
function removeItem(itemId: string) { emit('remove', props.list.id, itemId) }

function onSortEnd(event: { oldIndex: number, newIndex: number }) {
  if (event.oldIndex === event.newIndex) return
  const next = [...remaining.value]
  const [moved] = next.splice(event.oldIndex, 1)
  next.splice(event.newIndex, 0, moved)
  emit('reorder', props.list.id, [...next, ...completed.value])
}
</script>

<template>
  <div class="animate-screen-in flex h-full w-full flex-col overflow-hidden bg-(--bg) text-(--ink) font-sans antialiased">
    <header class="border-b border-(--line) bg-(--bg) px-4 pb-3.5 pt-2">
      <div class="mb-2 flex items-center gap-1">
        <button
          type="button"
          class="-ml-1 inline-flex cursor-default items-center gap-0.5 border-0 bg-transparent px-2 py-1.5 text-[15px] text-(--ink)"
          @click="emit('back')"
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
            <path d="M15 18l-6-6 6-6"/>
          </svg>
          <span class="text-(--ink-muted)">Lists</span>
        </button>

        <div class="flex-1" />

        <div ref="menuRef" class="relative">
          <button
            type="button"
            aria-label="List actions"
            class="cursor-default rounded-lg border-0 p-1.5 text-(--ink-muted) transition-colors duration-150"
            :class="menuOpen ? 'bg-(--surface-2)' : 'bg-transparent'"
            @click="menuOpen = !menuOpen"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
              <circle cx="5"  cy="12" r="1.6"/>
              <circle cx="12" cy="12" r="1.6"/>
              <circle cx="19" cy="12" r="1.6"/>
            </svg>
          </button>

          <div
            v-if="menuOpen"
            class="absolute right-0 top-full z-20 mt-1.5 min-w-[180px] rounded-xl border border-(--line) bg-(--surface) p-1 shadow-card-md"
          >
            <button
              type="button"
              class="flex w-full cursor-default items-center gap-2.5 rounded-lg border-0 bg-transparent px-3 py-2.5 text-left text-sm text-(--danger) hover:bg-[color-mix(in_oklab,var(--danger)_8%,transparent)]"
              @click="confirmDelete"
            >
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
                <path d="M4 7h16M9 7V5a2 2 0 012-2h2a2 2 0 012 2v2M6 7l1 12a2 2 0 002 2h6a2 2 0 002-2l1-12"/>
              </svg>
              Delete list
            </button>
          </div>
        </div>
      </div>

      <div class="flex items-end gap-3">
        <input
          v-if="renaming"
          v-model="nameDraft"
          autofocus
          class="min-w-0 flex-1 appearance-none border-0 border-b border-(--accent) bg-transparent p-0 font-display text-[28px] font-medium leading-[1.1] tracking-[-0.02em] text-(--ink) outline-none"
          @blur="commitRename"
          @keydown.enter="($event.currentTarget as HTMLInputElement).blur()"
          @keydown.escape="renaming = false; nameDraft = list.name"
        />
        <h1
          v-else
          class="m-0 cursor-text font-display text-[28px] font-medium leading-[1.1] tracking-[-0.02em]"
          title="Double-click to rename"
          @dblclick="startRename"
        >
          {{ list.name }}
        </h1>
      </div>
    </header>

    <div class="scrollbar-hide flex-1 overflow-auto px-5 pb-6 pt-3">
      <form
        class="mb-1 flex items-center gap-2 rounded-[14px] bg-(--surface) py-1 pl-4 pr-1 shadow-card-sm"
        @submit.prevent="addItem"
      >
        <input
          ref="inputRef"
          v-model="draft"
          type="text"
          placeholder="+ add item"
          class="min-w-0 flex-1 appearance-none border-0 bg-transparent py-2.5 text-base text-(--ink) outline-none placeholder:text-(--ink-faint)"
        />
        <button
          type="submit"
          :disabled="!draft.trim()"
          class="inline-flex h-9 w-9 cursor-default items-center justify-center rounded-[10px] border-0 transition-[background,color] duration-150"
          :class="draft.trim()
            ? 'bg-(--ink) text-(--bg)'
            : 'bg-(--line-strong) text-(--ink-faint)'"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M12 5v14M5 12h14"/>
          </svg>
        </button>
      </form>

      <Sortable
        :list="remaining"
        item-key="id"
        tag="div"
        :options="sortableOptions"
        @end="onSortEnd"
      >
        <template #item="{ element: it }">
          <ListRow
            :key="it.id"
            :item="it"
            density="regular"
            @toggle="toggleItem"
            @delete="removeItem"
            @change="changeItem"
          />
        </template>
      </Sortable>

      <ListRow
        v-for="it in completed"
        :key="it.id"
        :item="it"
        density="regular"
        @toggle="toggleItem"
        @delete="removeItem"
        @change="changeItem"
      />

      <div
        v-if="list.items.length === 0"
        class="py-10 text-center text-sm text-(--ink-faint)"
      >
        Add your first item above
      </div>
    </div>
  </div>
</template>

<style scoped>
:deep(.sort-ghost) {
  opacity: 0.4;
}
</style>
