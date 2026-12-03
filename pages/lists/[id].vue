<template>
  <ListDetail
    v-if="list"
    :list="mappedList"
    @back="goBack"
    @rename="renameList"
    @delete="deleteList"
    @add="addItem"
    @toggle="toggleItem"
    @change="changeItem"
    @remove="removeItem"
    @reorder="reorderItems"
  />
</template>

<script setup>
import { newId } from '#shared/protocol'

definePageMeta({ middleware: ['auth'] })

const route = useRoute()
const store = useStore()
const listId = route.params.id

const list = computed(() => store.lists.value.find(l => l.id === listId) ?? null)

useHead({ title: () => list.value?.title || 'List' })

// Only trust "missing" once the server has answered; the offline cache may
// predate a list created on another device.
watch([list, store.synced], ([next, synced]) => {
  if (synced && next === null) {
    throw createError({ statusCode: 404, statusMessage: 'List not found', message: 'This list doesn’t exist (anymore).', fatal: true })
  }
}, { immediate: true })

const openItems = computed(() => store.openItems(listId))
const boughtItems = computed(() => store.boughtItems(listId))

const mappedList = computed(() => ({
  id: listId,
  name: list.value?.title ?? '',
  items: [
    ...openItems.value.map(i => ({ id: i.id, text: i.name, done: false })),
    ...boughtItems.value.map(i => ({ id: i.id, text: i.name, done: true })),
  ],
}))

function goBack() {
  return navigateTo('/')
}

function renameList(_id, name) {
  store.mutate({ type: 'list.rename', id: listId, title: name })
}

async function deleteList() {
  store.mutate({ type: 'list.delete', id: listId })
  await navigateTo('/')
}

function addItem(_id, text) {
  store.mutate({ type: 'item.add', listId, id: newId(), name: text })
}

function toggleItem(_id, itemId) {
  const bought = boughtItems.value.some(i => i.id === itemId)
  const open = openItems.value.some(i => i.id === itemId)
  if (!bought && !open) return
  store.mutate({ type: 'item.setBought', listId, id: itemId, isBought: !bought })
}

function changeItem(_id, itemId, text) {
  store.mutate({ type: 'item.rename', listId, id: itemId, name: text })
}

function removeItem(_id, itemId) {
  store.mutate({ type: 'item.remove', listId, id: itemId })
}

function reorderItems(_id, items) {
  // `items` is the full list (open then completed); only open items are ranked.
  const order = items.filter(i => !i.done).map(i => i.id)
  store.mutate({ type: 'items.reorder', listId, order })
}
</script>
