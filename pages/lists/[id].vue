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
import { useDocument, useCollection, useFirestore } from 'vuefire'
import {
  collection, doc, updateDoc, addDoc, deleteDoc,
  orderBy, where, query, writeBatch, and, getDocs, Timestamp,
} from 'firebase/firestore'

definePageMeta({ middleware: ['auth'] })

const route = useRoute()
const firestore = useFirestore()

const listRef = doc(collection(firestore, 'lists'), route.params.id)
const itemsRef = collection(firestore, 'lists', route.params.id, 'items')

const list = useDocument(listRef)

useHead({ title: () => list.value?.title || 'List' })

watch(list, (next) => {
  if (next === null) {
    throw createError({ statusCode: 404, statusMessage: 'List not found', fatal: true })
  }
})

const openItems = useCollection(query(
  itemsRef,
  where('is_bought', '==', false),
  orderBy('sort_order', 'desc'),
))

const boughtItems = useCollection(query(
  itemsRef,
  and(
    where('is_bought', '==', true),
    where('updated_at', '>=', Timestamp.fromMillis(Date.now() - 86400000)),
  ),
))

const mappedList = computed(() => ({
  id: route.params.id,
  name: list.value?.title ?? '',
  items: [
    ...(openItems.value ?? []).map(i => ({ id: i.id, text: i.name ?? '', done: false })),
    ...(boughtItems.value ?? []).map(i => ({ id: i.id, text: i.name ?? '', done: true })),
  ],
}))

function goBack() {
  return navigateTo('/')
}

function touchList() {
  return updateDoc(listRef, { updated_at: Timestamp.now() })
}

async function renameList(_id, name) {
  await updateDoc(listRef, { title: name, updated_at: Timestamp.now() })
}

async function deleteList() {
  const snap = await getDocs(itemsRef)
  const batch = writeBatch(firestore)
  snap.forEach(d => batch.delete(d.ref))
  batch.delete(listRef)
  await batch.commit()
  await navigateTo('/')
}

async function addItem(_id, text) {
  await Promise.all([
    addDoc(itemsRef, {
      name: text,
      is_bought: false,
      sort_order: (openItems.value?.length ?? 0) + 1,
      updated_at: Timestamp.now(),
    }),
    touchList(),
  ])
}

async function toggleItem(_id, itemId) {
  const it = (openItems.value ?? []).find(i => i.id === itemId)
       ?? (boughtItems.value ?? []).find(i => i.id === itemId)
  if (!it) return
  await Promise.all([
    updateDoc(doc(itemsRef, itemId), {
      is_bought: !it.is_bought,
      updated_at: Timestamp.now(),
    }),
    touchList(),
  ])
}

async function changeItem(_id, itemId, text) {
  await Promise.all([
    updateDoc(doc(itemsRef, itemId), { name: text }),
    touchList(),
  ])
}

async function removeItem(_id, itemId) {
  await Promise.all([
    deleteDoc(doc(itemsRef, itemId)),
    touchList(),
  ])
}

async function reorderItems(_id, items) {
  // `items` is the full list (open then completed). Only open items have a
  // meaningful sort_order; rewrite them top-to-bottom.
  const open = items.filter(i => !i.done)
  const batch = writeBatch(firestore)
  open.forEach((it, idx) => {
    batch.update(doc(itemsRef, it.id), { sort_order: open.length - idx })
  })
  batch.update(listRef, { updated_at: Timestamp.now() })
  await batch.commit()
}
</script>
