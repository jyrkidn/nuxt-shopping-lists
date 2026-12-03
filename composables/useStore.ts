// Live data store: one WebSocket to the Durable Object, which sends the full
// state (lists + visible items) on connect and after every change.
//
// Changes are applied locally right away (optimistic) and queued until the
// server acknowledges them. A server snapshot replaces the confirmed state and
// any still-unacknowledged changes are re-applied on top, so the UI never
// flickers back. Queued changes survive reconnects and app restarts; every
// operation is idempotent, so re-sending one the server already applied is
// harmless.

import { computed, ref, shallowRef } from 'vue'
import {
  BOUGHT_VISIBLE_MS,
  type ClientMessage, type ItemRow, type ListRow, type Op, type ServerMessage,
} from '#shared/protocol'

interface State { lists: ListRow[], items: ItemRow[] }

const CACHE_KEY = 'lists-store-v1'
const PING_INTERVAL_MS = 25_000
const PONG_TIMEOUT_MS = 10_000

const confirmed = shallowRef<State | null>(null)
const pending = shallowRef<ClientMessage[]>([])
const status = ref<'idle' | 'connecting' | 'open' | 'closed'>('idle')
// True once the server has sent state in this session (not just the cache).
const synced = ref(false)

let ws: WebSocket | null = null
let seq = 0
let wanted = false
let retry = 0
let reconnectTimer: ReturnType<typeof setTimeout> | null = null
let pingTimer: ReturnType<typeof setInterval> | null = null
let pongTimer: ReturnType<typeof setTimeout> | null = null
let listenersAdded = false
let onUnauthorized: (() => void) | null = null

function applyOp(state: State, op: Op, now: number): State {
  const touch = (lists: ListRow[], listId: string) =>
    lists.map(l => (l.id === listId ? { ...l, updated_at: now } : l))
  const topOf = (listId: string) => state.items
    .filter(i => i.list_id === listId && !i.is_bought)
    .reduce((max, i) => Math.max(max, i.sort_order), 0)

  switch (op.type) {
    case 'list.create':
      if (state.lists.some(l => l.id === op.id)) return state
      return { ...state, lists: [...state.lists, { id: op.id, title: op.title || 'New list', updated_at: now }] }
    case 'list.rename':
      return { ...state, lists: state.lists.map(l => (l.id === op.id ? { ...l, title: op.title, updated_at: now } : l)) }
    case 'list.delete':
      return { lists: state.lists.filter(l => l.id !== op.id), items: state.items.filter(i => i.list_id !== op.id) }
    case 'item.add':
      if (state.items.some(i => i.list_id === op.listId && i.id === op.id)) return state
      return {
        lists: touch(state.lists, op.listId),
        items: [...state.items, {
          id: op.id, list_id: op.listId, name: op.name, is_bought: false, sort_order: topOf(op.listId) + 1, updated_at: now,
        }],
      }
    case 'item.setBought':
      return {
        lists: touch(state.lists, op.listId),
        items: state.items.map(i => (i.list_id === op.listId && i.id === op.id
          ? { ...i, is_bought: op.isBought, updated_at: now }
          : i)),
      }
    case 'item.rename':
      return {
        lists: touch(state.lists, op.listId),
        items: state.items.map(i => (i.list_id === op.listId && i.id === op.id ? { ...i, name: op.name } : i)),
      }
    case 'item.remove':
      return {
        lists: touch(state.lists, op.listId),
        items: state.items.filter(i => !(i.list_id === op.listId && i.id === op.id)),
      }
    case 'items.reorder': {
      const rank = new Map(op.order.map((id, idx) => [id, op.order.length - idx]))
      return {
        lists: touch(state.lists, op.listId),
        items: state.items.map(i => (i.list_id === op.listId && !i.is_bought && rank.has(i.id)
          ? { ...i, sort_order: rank.get(i.id)! }
          : i)),
      }
    }
  }
}

const view = computed<State | null>(() => {
  if (!confirmed.value) return null
  const now = Date.now()
  return pending.value.reduce((s, m) => applyOp(s, m.op, now), confirmed.value)
})

function saveCache() {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify({ confirmed: confirmed.value, pending: pending.value }))
  } catch {}
}

function loadCache() {
  if (confirmed.value) return
  try {
    const raw = localStorage.getItem(CACHE_KEY)
    if (!raw) return
    const cached = JSON.parse(raw) as { confirmed: State | null, pending: ClientMessage[] }
    confirmed.value = cached.confirmed
    pending.value = cached.pending ?? []
    seq = pending.value.reduce((max, m) => Math.max(max, m.seq), 0)
  } catch {}
}

function send(msg: ClientMessage) {
  if (ws?.readyState === WebSocket.OPEN) ws.send(JSON.stringify(msg))
}

function stopTimers() {
  if (pingTimer) clearInterval(pingTimer)
  if (pongTimer) clearTimeout(pongTimer)
  pingTimer = pongTimer = null
}

function scheduleReconnect() {
  if (!wanted || reconnectTimer) return
  const delay = Math.min(30_000, 500 * 2 ** retry++)
  reconnectTimer = setTimeout(() => {
    reconnectTimer = null
    open()
  }, delay)
}

function open() {
  if (!wanted || (ws && ws.readyState <= WebSocket.OPEN)) return
  status.value = 'connecting'
  const proto = location.protocol === 'https:' ? 'wss:' : 'ws:'
  const socket = new WebSocket(useRuntimeConfig().public.wsUrl || `${proto}//${location.host}/ws`)
  ws = socket

  socket.onopen = () => {
    status.value = 'open'
    retry = 0
    for (const msg of pending.value) send(msg)
    pingTimer = setInterval(() => {
      socket.send('ping')
      pongTimer ??= setTimeout(() => socket.close(), PONG_TIMEOUT_MS)
    }, PING_INTERVAL_MS)
  }

  socket.onmessage = (event) => {
    if (event.data === 'pong') {
      if (pongTimer) clearTimeout(pongTimer)
      pongTimer = null
      return
    }
    const msg = JSON.parse(event.data) as ServerMessage
    if (msg.type === 'error') {
      console.warn('Change rejected:', msg.message)
      return
    }
    confirmed.value = { lists: msg.lists, items: msg.items }
    synced.value = true
    if (msg.ack != null) pending.value = pending.value.filter(m => m.seq > msg.ack!)
    saveCache()
  }

  socket.onclose = (event) => {
    if (ws !== socket) return
    ws = null
    stopTimers()
    status.value = 'closed'
    if (event.code === 4401 || event.code === 1008) {
      // Session ended (expired, revoked, or signed out elsewhere).
      wanted = false
      onUnauthorized?.()
      return
    }
    scheduleReconnect()
  }
  // A failed connection attempt fires onclose next; reconnect happens there.
  socket.onerror = () => {}
}

function reconnectNow() {
  if (!wanted || document.visibilityState !== 'visible') return
  if (ws && ws.readyState <= WebSocket.OPEN) return
  if (reconnectTimer) clearTimeout(reconnectTimer)
  reconnectTimer = null
  retry = 0
  open()
}

export function useStore() {
  function connect(handleUnauthorized: () => void) {
    onUnauthorized = handleUnauthorized
    loadCache()
    wanted = true
    if (!listenersAdded) {
      listenersAdded = true
      document.addEventListener('visibilitychange', reconnectNow)
      window.addEventListener('online', reconnectNow)
    }
    open()
  }

  function disconnect({ clear = false } = {}) {
    wanted = false
    if (reconnectTimer) clearTimeout(reconnectTimer)
    reconnectTimer = null
    stopTimers()
    const socket = ws
    ws = null
    socket?.close(1000)
    status.value = 'idle'
    if (clear) {
      synced.value = false
      confirmed.value = null
      pending.value = []
      try { localStorage.removeItem(CACHE_KEY) } catch {}
    }
  }

  function mutate(op: Op) {
    const msg = { seq: ++seq, op }
    pending.value = [...pending.value, msg]
    saveCache()
    send(msg)
  }

  const lists = computed(() => view.value?.lists ?? [])
  const loaded = computed(() => view.value !== null)

  function openItems(listId: string) {
    return (view.value?.items ?? [])
      .filter(i => i.list_id === listId && !i.is_bought)
      .sort((a, b) => b.sort_order - a.sort_order)
  }

  function boughtItems(listId: string) {
    const cutoff = Date.now() - BOUGHT_VISIBLE_MS
    return (view.value?.items ?? [])
      .filter(i => i.list_id === listId && i.is_bought && i.updated_at >= cutoff)
      .sort((a, b) => b.updated_at - a.updated_at)
  }

  return { status, loaded, synced, lists, openItems, boughtItems, connect, disconnect, mutate }
}
