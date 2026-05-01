<template>
  <ListsOverview
    :lists="mappedLists"
    @open="openList"
    @delete="deleteList"
    @add="createList"
  >
    <template #banner>
      <InstallBanner
        v-if="installPrompt.shouldShow.value"
        :is-ios="installPrompt.isIos.value"
        :can-prompt="installPrompt.canPrompt.value"
        @install="installPrompt.install"
        @dismiss="installPrompt.dismiss"
      />
    </template>

    <template #user-meta>
      <span class="font-mono text-[11px] text-(--ink-faint)">
        {{ user?.email ?? 'Signed out' }}
      </span>
      <span class="mx-2 font-mono text-[11px] text-(--ink-faint)" aria-hidden="true">·</span>
      <button
        type="button"
        class="cursor-default font-mono text-[11px] text-(--ink-faint) underline-offset-2 hover:text-(--ink-muted) hover:underline"
        @click="handleSignOut"
      >
        Sign out
      </button>
    </template>
  </ListsOverview>
</template>

<script setup>
import { useCollection, useFirestore, useCurrentUser, useFirebaseAuth } from 'vuefire'
import {
  collection, doc, addDoc, getDocs,
  collectionGroup, query, where, writeBatch, onSnapshot, Timestamp,
} from 'firebase/firestore'
import { signOut } from 'firebase/auth'

definePageMeta({ middleware: ['auth'] })

const firestore = useFirestore()
const auth = useFirebaseAuth()
const user = useCurrentUser()

const installPrompt = useInstallPrompt()

const lists = useCollection(collection(firestore, 'lists'))

// Per-list open items, derived from a collectionGroup subscription. We need
// each item's parent list id, which VueFire's serializer drops, so we go
// through onSnapshot directly.
const openItemsByList = ref(new Map())
let unsubOpenItems = null

onMounted(() => {
  const q = query(collectionGroup(firestore, 'items'), where('is_bought', '==', false))
  unsubOpenItems = onSnapshot(q, (snap) => {
    const next = new Map()
    snap.forEach(d => {
      const listId = d.ref.parent.parent?.id
      if (!listId) return
      const arr = next.get(listId) ?? []
      arr.push({ id: d.id, text: d.get('name') ?? '', done: false })
      next.set(listId, arr)
    })
    openItemsByList.value = next
  })
})

onUnmounted(() => unsubOpenItems?.())

const mappedLists = computed(() => {
  const tsOf = (l) => l.updated_at?.toMillis?.() ?? 0
  return [...(lists.value ?? [])]
    .sort((a, b) => tsOf(b) - tsOf(a))
    .map(l => ({
      id: l.id,
      name: l.title ?? '',
      items: openItemsByList.value.get(l.id) ?? [],
    }))
})

function openList(id) {
  return navigateTo(`/lists/${id}`)
}

async function createList() {
  const docRef = await addDoc(collection(firestore, 'lists'), {
    title: 'New list',
    updated_at: Timestamp.now(),
  })
  await navigateTo(`/lists/${docRef.id}`)
}

async function deleteList(id) {
  const itemsRef = collection(firestore, 'lists', id, 'items')
  const snap = await getDocs(itemsRef)
  const batch = writeBatch(firestore)
  snap.forEach(d => batch.delete(d.ref))
  batch.delete(doc(firestore, 'lists', id))
  await batch.commit()
}

async function handleSignOut() {
  if (!window.confirm('Sign out?')) return
  await signOut(auth)
  await navigateTo('/login')
}
</script>
