// Message shapes shared by the Worker (worker/store.ts) and the client
// (composables/useStore.ts).

export interface ListRow {
  id: string
  title: string
  updated_at: number
}

export interface ItemRow {
  id: string
  list_id: string
  name: string
  is_bought: boolean
  sort_order: number
  updated_at: number
}

export type Op =
  | { type: 'list.create', id: string, title: string }
  | { type: 'list.rename', id: string, title: string }
  | { type: 'list.delete', id: string }
  | { type: 'item.add', listId: string, id: string, name: string }
  | { type: 'item.setBought', listId: string, id: string, isBought: boolean }
  | { type: 'item.rename', listId: string, id: string, name: string }
  | { type: 'item.remove', listId: string, id: string }
  // Open item ids, top to bottom.
  | { type: 'items.reorder', listId: string, order: string[] }

export interface ClientMessage {
  seq: number
  op: Op
}

export type ServerMessage =
  | { type: 'snapshot', ack?: number, lists: ListRow[], items: ItemRow[] }
  | { type: 'error', ack: number, message: string }

// Bought items stay visible (crossed out) for this long.
export const BOUGHT_VISIBLE_MS = 24 * 60 * 60 * 1000

export const LIMITS = {
  title: 200,
  name: 500,
  reorder: 2000,
}

export const ID_PATTERN = /^[A-Za-z0-9_-]{1,64}$/

export function newId(): string {
  // 20 chars, same alphabet and length as Firestore auto-ids.
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789'
  const bytes = crypto.getRandomValues(new Uint8Array(20))
  let id = ''
  for (const b of bytes) id += alphabet[b % alphabet.length]
  return id
}
