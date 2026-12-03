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
import { newId } from '#shared/protocol'

definePageMeta({ middleware: ['auth'] })

const { user, logout } = useAuth()
const store = useStore()

const installPrompt = useInstallPrompt()

const mappedLists = computed(() =>
  [...store.lists.value]
    .sort((a, b) => b.updated_at - a.updated_at)
    .map(l => ({
      id: l.id,
      name: l.title ?? '',
      items: store.openItems(l.id).map(i => ({ id: i.id, text: i.name, done: false })),
    })),
)

function openList(id) {
  return navigateTo(`/lists/${id}`)
}

async function createList() {
  const id = newId()
  store.mutate({ type: 'list.create', id, title: 'New list' })
  await navigateTo(`/lists/${id}`)
}

function deleteList(id) {
  store.mutate({ type: 'list.delete', id })
}

async function handleSignOut() {
  if (!window.confirm('Sign out?')) return
  await logout()
  await navigateTo('/login')
}
</script>
