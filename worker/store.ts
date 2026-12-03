import { DurableObject } from 'cloudflare:workers'
import {
  BOUGHT_VISIBLE_MS, ID_PATTERN, LIMITS,
  type ClientMessage, type ItemRow, type ListRow, type Op,
} from '../shared/protocol'
import {
  getDummyHash, hashPassword, randomToken, secretsMatch, sha256Hex, verifyPassword,
} from './crypto'

const SESSION_TTL_MS = 90 * 24 * 60 * 60 * 1000
// Sliding expiry: extend the session when less than this much time is left.
const SESSION_RENEW_BELOW_MS = 60 * 24 * 60 * 60 * 1000

const LOGIN_WINDOW_MS = 15 * 60 * 1000
const MAX_ATTEMPTS_PER_EMAIL = 5
const MAX_ATTEMPTS_PER_IP = 20

const MIN_PASSWORD_LENGTH = 12

interface SocketAttachment {
  userId: number
  tokenHash: string
}

class HttpError extends Error {
  constructor(public status: number, message: string) { super(message) }
}

function json(body: unknown, init: ResponseInit = {}): Response {
  const headers = new Headers(init.headers)
  headers.set('Content-Type', 'application/json')
  headers.set('Cache-Control', 'no-store')
  headers.set('X-Content-Type-Options', 'nosniff')
  return new Response(JSON.stringify(body), { ...init, headers })
}

function readCookie(request: Request, name: string): string | null {
  const header = request.headers.get('Cookie')
  if (!header) return null
  for (const part of header.split(';')) {
    const [k, ...v] = part.trim().split('=')
    if (k === name) return v.join('=')
  }
  return null
}

function sessionCookie(request: Request, token: string, maxAgeSeconds: number): string {
  const secure = new URL(request.url).protocol === 'https:' ? '; Secure' : ''
  return `sid=${token}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${maxAgeSeconds}${secure}`
}

async function readJson<T>(request: Request): Promise<T> {
  try {
    return await request.json() as T
  } catch {
    throw new HttpError(400, 'Invalid JSON')
  }
}

function str(value: unknown, max: number, field: string): string {
  if (typeof value !== 'string') throw new HttpError(400, `${field} must be a string`)
  const v = value.trim()
  if (v.length > max) throw new HttpError(400, `${field} is too long`)
  return v
}

function id(value: unknown, field = 'id'): string {
  if (typeof value !== 'string' || !ID_PATTERN.test(value)) throw new HttpError(400, `Invalid ${field}`)
  return value
}

export class Store extends DurableObject<Env> {
  private sql: SqlStorage

  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env)
    this.sql = ctx.storage.sql
    this.migrate()
    // Client keepalives are answered without waking the object.
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong'))
  }

  private migrate() {
    this.sql.exec(`
      CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY,
        email TEXT NOT NULL UNIQUE,
        password_hash TEXT NOT NULL,
        created_at INTEGER NOT NULL
      );
      CREATE TABLE IF NOT EXISTS sessions (
        token_hash TEXT PRIMARY KEY,
        user_id INTEGER NOT NULL,
        created_at INTEGER NOT NULL,
        expires_at INTEGER NOT NULL
      );
      CREATE INDEX IF NOT EXISTS sessions_user ON sessions (user_id);
      CREATE TABLE IF NOT EXISTS login_attempts (
        key TEXT PRIMARY KEY,
        count INTEGER NOT NULL,
        window_start INTEGER NOT NULL
      );
      CREATE TABLE IF NOT EXISTS lists (
        id TEXT PRIMARY KEY,
        title TEXT NOT NULL,
        updated_at INTEGER NOT NULL
      );
      CREATE TABLE IF NOT EXISTS items (
        list_id TEXT NOT NULL,
        id TEXT NOT NULL,
        name TEXT NOT NULL,
        is_bought INTEGER NOT NULL DEFAULT 0,
        sort_order REAL NOT NULL DEFAULT 0,
        updated_at INTEGER NOT NULL,
        PRIMARY KEY (list_id, id)
      );
      CREATE INDEX IF NOT EXISTS items_bought ON items (is_bought, updated_at);
    `)
  }

  // ---------------------------------------------------------------- HTTP

  async fetch(request: Request): Promise<Response> {
    try {
      return await this.route(request)
    } catch (err) {
      if (err instanceof HttpError) return json({ error: err.message }, { status: err.status })
      console.error(err)
      return json({ error: 'Internal error' }, { status: 500 })
    }
  }

  private async route(request: Request): Promise<Response> {
    const url = new URL(request.url)
    const path = url.pathname
    const method = request.method

    if (path.startsWith('/api/admin/')) return this.admin(request, path.slice('/api/admin/'.length))

    if (path === '/ws') return this.openSocket(request)
    if (path === '/api/me' && method === 'GET') return this.me(request)
    if (path === '/api/login' && method === 'POST') return this.login(request)
    if (path === '/api/logout' && method === 'POST') return this.logout(request)

    throw new HttpError(404, 'Not found')
  }

  private assertOrigin(request: Request) {
    const origin = request.headers.get('Origin')
    const allowed = new Set([new URL(request.url).origin])
    for (const o of (this.env.ALLOWED_ORIGINS ?? '').split(',')) if (o.trim()) allowed.add(o.trim())
    if (!origin || !allowed.has(origin)) throw new HttpError(403, 'Forbidden')
  }

  private async sessionUser(request: Request) {
    const token = readCookie(request, 'sid')
    if (!token) return null
    const tokenHash = await sha256Hex(token)
    const row = this.sql.exec<{ user_id: number, email: string, expires_at: number }>(
      `SELECT s.user_id, u.email, s.expires_at FROM sessions s JOIN users u ON u.id = s.user_id
       WHERE s.token_hash = ? AND s.expires_at > ?`,
      tokenHash, Date.now(),
    ).toArray()[0]
    if (!row) return null
    return { token, tokenHash, userId: row.user_id, email: row.email, expiresAt: row.expires_at }
  }

  private async me(request: Request) {
    const session = await this.sessionUser(request)
    if (!session) throw new HttpError(401, 'Not signed in')

    const headers = new Headers()
    const now = Date.now()
    if (session.expiresAt - now < SESSION_RENEW_BELOW_MS) {
      this.sql.exec('UPDATE sessions SET expires_at = ? WHERE token_hash = ?', now + SESSION_TTL_MS, session.tokenHash)
      headers.append('Set-Cookie', sessionCookie(request, session.token, SESSION_TTL_MS / 1000))
    }
    return json({ email: session.email }, { headers })
  }

  // Counts an attempt against `key`; returns false when over the limit.
  private takeAttempt(key: string, max: number, now: number): boolean {
    const row = this.sql.exec<{ count: number, window_start: number }>(
      'SELECT count, window_start FROM login_attempts WHERE key = ?', key,
    ).toArray()[0]
    if (!row || now - row.window_start > LOGIN_WINDOW_MS) {
      this.sql.exec('INSERT OR REPLACE INTO login_attempts (key, count, window_start) VALUES (?, 1, ?)', key, now)
      return true
    }
    if (row.count >= max) return false
    this.sql.exec('UPDATE login_attempts SET count = count + 1 WHERE key = ?', key)
    return true
  }

  private async login(request: Request) {
    this.assertOrigin(request)
    const body = await readJson<{ email?: unknown, password?: unknown }>(request)
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : ''
    const password = typeof body.password === 'string' ? body.password : ''
    if (!email || !password || email.length > 320 || password.length > 1024) {
      throw new HttpError(400, 'Email and password are required')
    }

    const now = Date.now()
    this.sql.exec('DELETE FROM login_attempts WHERE window_start < ?', now - LOGIN_WINDOW_MS)
    this.sql.exec('DELETE FROM sessions WHERE expires_at < ?', now)

    const ip = request.headers.get('CF-Connecting-IP') ?? 'unknown'
    const emailOk = this.takeAttempt(`email:${email}`, MAX_ATTEMPTS_PER_EMAIL, now)
    const ipOk = this.takeAttempt(`ip:${ip}`, MAX_ATTEMPTS_PER_IP, now)
    if (!emailOk || !ipOk) throw new HttpError(429, 'Too many attempts. Try again in 15 minutes.')

    const user = this.sql.exec<{ id: number, password_hash: string }>(
      'SELECT id, password_hash FROM users WHERE email = ?', email,
    ).toArray()[0]
    const valid = await verifyPassword(password, user?.password_hash ?? await getDummyHash())
    if (!user || !valid) throw new HttpError(401, 'Invalid email or password')

    this.sql.exec('DELETE FROM login_attempts WHERE key = ?', `email:${email}`)

    const token = randomToken()
    this.sql.exec(
      'INSERT INTO sessions (token_hash, user_id, created_at, expires_at) VALUES (?, ?, ?, ?)',
      await sha256Hex(token), user.id, now, now + SESSION_TTL_MS,
    )
    return json({ email }, { headers: { 'Set-Cookie': sessionCookie(request, token, SESSION_TTL_MS / 1000) } })
  }

  private async logout(request: Request) {
    this.assertOrigin(request)
    const session = await this.sessionUser(request)
    if (session) {
      this.sql.exec('DELETE FROM sessions WHERE token_hash = ?', session.tokenHash)
      this.closeSockets(a => a.tokenHash === session.tokenHash)
    }
    return json({ ok: true }, { headers: { 'Set-Cookie': sessionCookie(request, '', 0) } })
  }

  // ----------------------------------------------------------- WebSocket

  private async openSocket(request: Request) {
    if (request.headers.get('Upgrade') !== 'websocket') throw new HttpError(426, 'Expected WebSocket')
    this.assertOrigin(request)
    const session = await this.sessionUser(request)
    if (!session) throw new HttpError(401, 'Not signed in')

    const [client, server] = Object.values(new WebSocketPair())
    this.ctx.acceptWebSocket(server)
    server.serializeAttachment({ userId: session.userId, tokenHash: session.tokenHash } satisfies SocketAttachment)
    server.send(JSON.stringify({ type: 'snapshot', ...this.snapshot() }))
    return new Response(null, { status: 101, webSocket: client })
  }

  async webSocketMessage(ws: WebSocket, raw: string | ArrayBuffer) {
    const attachment = ws.deserializeAttachment() as SocketAttachment | null
    const valid = attachment && this.sql.exec(
      'SELECT 1 FROM sessions WHERE token_hash = ? AND expires_at > ?', attachment.tokenHash, Date.now(),
    ).toArray().length > 0
    if (!valid) {
      ws.close(4401, 'Session expired')
      return
    }

    let msg: ClientMessage
    try {
      msg = JSON.parse(typeof raw === 'string' ? raw : new TextDecoder().decode(raw))
      if (typeof msg?.seq !== 'number' || !msg.op) throw new Error()
    } catch {
      ws.close(4400, 'Bad message')
      return
    }

    try {
      this.ctx.storage.transactionSync(() => this.apply(msg.op))
    } catch (err) {
      const message = err instanceof HttpError ? err.message : 'Could not apply change'
      if (!(err instanceof HttpError)) console.error(err)
      // Send the error plus fresh state so the client drops its optimistic change.
      ws.send(JSON.stringify({ type: 'error', ack: msg.seq, message }))
      ws.send(JSON.stringify({ type: 'snapshot', ack: msg.seq, ...this.snapshot() }))
      return
    }
    this.broadcast(ws, msg.seq)
  }

  async webSocketClose(ws: WebSocket, code: number) {
    // Hibernation API: the runtime already closed the socket; nothing to keep.
    try { ws.close(code === 1005 ? 1000 : code) } catch {}
  }

  private closeSockets(match: (a: SocketAttachment) => boolean) {
    for (const ws of this.ctx.getWebSockets()) {
      const a = ws.deserializeAttachment() as SocketAttachment | null
      if (a && match(a)) ws.close(4401, 'Session ended')
    }
  }

  private snapshot(): { lists: ListRow[], items: ItemRow[] } {
    const lists = this.sql.exec<ListRow & Record<string, SqlStorageValue>>(
      'SELECT id, title, updated_at FROM lists',
    ).toArray()
    const items = this.sql.exec<{ id: string, list_id: string, name: string, is_bought: number, sort_order: number, updated_at: number }>(
      `SELECT id, list_id, name, is_bought, sort_order, updated_at FROM items
       WHERE is_bought = 0 OR updated_at >= ?`,
      Date.now() - BOUGHT_VISIBLE_MS,
    ).toArray().map(i => ({ ...i, is_bought: i.is_bought === 1 }))
    return { lists, items }
  }

  private broadcast(sender: WebSocket | null, seq?: number) {
    const body = JSON.stringify(this.snapshot())
    // body is a JSON object; splice the type (and ack for the sender) in front.
    const plain = `{"type":"snapshot",${body.slice(1)}`
    for (const ws of this.ctx.getWebSockets()) {
      try {
        ws.send(ws === sender ? `{"type":"snapshot","ack":${seq},${body.slice(1)}` : plain)
      } catch {}
    }
  }

  // -------------------------------------------------------------- Writes

  private touch(listId: string, now: number) {
    this.sql.exec('UPDATE lists SET updated_at = ? WHERE id = ?', now, listId)
  }

  private assertList(listId: string) {
    const exists = this.sql.exec('SELECT 1 FROM lists WHERE id = ?', listId).toArray().length > 0
    if (!exists) throw new HttpError(404, 'List not found')
  }

  private apply(op: Op) {
    const now = Date.now()
    switch (op?.type) {
      case 'list.create': {
        const title = str(op.title, LIMITS.title, 'title') || 'New list'
        this.sql.exec('INSERT OR IGNORE INTO lists (id, title, updated_at) VALUES (?, ?, ?)', id(op.id), title, now)
        return
      }
      case 'list.rename': {
        const title = str(op.title, LIMITS.title, 'title')
        if (!title) throw new HttpError(400, 'Title is required')
        this.sql.exec('UPDATE lists SET title = ?, updated_at = ? WHERE id = ?', title, now, id(op.id))
        return
      }
      case 'list.delete': {
        const listId = id(op.id)
        this.sql.exec('DELETE FROM items WHERE list_id = ?', listId)
        this.sql.exec('DELETE FROM lists WHERE id = ?', listId)
        return
      }
      case 'item.add': {
        const listId = id(op.listId, 'listId')
        const name = str(op.name, LIMITS.name, 'name')
        if (!name) throw new HttpError(400, 'Name is required')
        this.assertList(listId)
        // New items go on top (open items are sorted by sort_order, descending).
        const top = this.sql.exec<{ top: number | null }>(
          'SELECT MAX(sort_order) AS top FROM items WHERE list_id = ? AND is_bought = 0', listId,
        ).one().top ?? 0
        this.sql.exec(
          `INSERT OR IGNORE INTO items (list_id, id, name, is_bought, sort_order, updated_at)
           VALUES (?, ?, ?, 0, ?, ?)`,
          listId, id(op.id), name, top + 1, now,
        )
        this.touch(listId, now)
        return
      }
      case 'item.setBought': {
        const listId = id(op.listId, 'listId')
        if (typeof op.isBought !== 'boolean') throw new HttpError(400, 'Invalid isBought')
        this.sql.exec(
          'UPDATE items SET is_bought = ?, updated_at = ? WHERE list_id = ? AND id = ?',
          op.isBought ? 1 : 0, now, listId, id(op.id),
        )
        this.touch(listId, now)
        return
      }
      case 'item.rename': {
        const listId = id(op.listId, 'listId')
        const name = str(op.name, LIMITS.name, 'name')
        if (!name) throw new HttpError(400, 'Name is required')
        this.sql.exec('UPDATE items SET name = ? WHERE list_id = ? AND id = ?', name, listId, id(op.id))
        this.touch(listId, now)
        return
      }
      case 'item.remove': {
        const listId = id(op.listId, 'listId')
        this.sql.exec('DELETE FROM items WHERE list_id = ? AND id = ?', listId, id(op.id))
        this.touch(listId, now)
        return
      }
      case 'items.reorder': {
        const listId = id(op.listId, 'listId')
        if (!Array.isArray(op.order) || op.order.length > LIMITS.reorder) throw new HttpError(400, 'Invalid order')
        const order = op.order.map(v => id(v))
        order.forEach((itemId, idx) => {
          this.sql.exec(
            'UPDATE items SET sort_order = ? WHERE list_id = ? AND id = ? AND is_bought = 0',
            order.length - idx, listId, itemId,
          )
        })
        this.touch(listId, now)
        return
      }
      default:
        throw new HttpError(400, 'Unknown operation')
    }
  }

  // --------------------------------------------------------------- Admin

  private async admin(request: Request, action: string) {
    const secret = this.env.ADMIN_SECRET
    if (!secret) throw new HttpError(503, 'Admin API is disabled (ADMIN_SECRET not set)')
    const auth = request.headers.get('Authorization') ?? ''
    const provided = auth.startsWith('Bearer ') ? auth.slice(7) : ''
    if (!provided || !(await secretsMatch(provided, secret))) throw new HttpError(401, 'Unauthorized')

    const method = request.method
    const url = new URL(request.url)

    if (action === 'users' && method === 'GET') {
      const users = this.sql.exec(
        `SELECT u.email, u.created_at,
           (SELECT COUNT(*) FROM sessions s WHERE s.user_id = u.id AND s.expires_at > ?) AS active_sessions
         FROM users u ORDER BY u.email`,
        Date.now(),
      ).toArray()
      return json({ users })
    }

    if (action === 'users' && method === 'PUT') {
      const body = await readJson<{ email?: unknown, password?: unknown }>(request)
      const email = str(body.email, 320, 'email').toLowerCase()
      if (!/^[^\s@]+@[^\s@]+$/.test(email)) throw new HttpError(400, 'Invalid email')
      if (typeof body.password !== 'string' || body.password.length < MIN_PASSWORD_LENGTH) {
        throw new HttpError(400, `Password must be at least ${MIN_PASSWORD_LENGTH} characters`)
      }
      if (body.password.length > 1024) throw new HttpError(400, 'Password is too long')
      const hash = await hashPassword(body.password)
      const existing = this.sql.exec<{ id: number }>('SELECT id FROM users WHERE email = ?', email).toArray()[0]
      if (existing) {
        // Changing a password signs the user out everywhere.
        this.sql.exec('UPDATE users SET password_hash = ? WHERE id = ?', hash, existing.id)
        this.sql.exec('DELETE FROM sessions WHERE user_id = ?', existing.id)
        this.closeSockets(a => a.userId === existing.id)
        return json({ email, updated: true })
      }
      this.sql.exec('INSERT INTO users (email, password_hash, created_at) VALUES (?, ?, ?)', email, hash, Date.now())
      return json({ email, created: true })
    }

    if ((action === 'users' && method === 'DELETE') || (action === 'sessions/revoke' && method === 'POST')) {
      const email = (url.searchParams.get('email') ?? '').trim().toLowerCase()
      const user = this.sql.exec<{ id: number }>('SELECT id FROM users WHERE email = ?', email).toArray()[0]
      if (!user) throw new HttpError(404, 'No such user')
      const revoked = this.sql.exec('DELETE FROM sessions WHERE user_id = ?', user.id).rowsWritten
      this.closeSockets(a => a.userId === user.id)
      if (action === 'users') this.sql.exec('DELETE FROM users WHERE id = ?', user.id)
      return json({ email, deleted: action === 'users', revokedSessions: revoked })
    }

    if (action === 'export' && method === 'GET') {
      return json({
        exported_at: Date.now(),
        lists: this.sql.exec('SELECT id, title, updated_at FROM lists').toArray(),
        items: this.sql.exec('SELECT list_id, id, name, is_bought, sort_order, updated_at FROM items').toArray(),
      })
    }

    if (action === 'import' && method === 'POST') {
      const body = await readJson<{ replace?: boolean, lists?: ListRow[], items?: ItemRow[] }>(request)
      if (!Array.isArray(body.lists) || !Array.isArray(body.items)) throw new HttpError(400, 'lists and items are required')
      const hasData = this.sql.exec('SELECT 1 FROM lists LIMIT 1').toArray().length > 0
      if (hasData && !body.replace) throw new HttpError(409, 'Store already has data; pass "replace": true to overwrite')

      this.ctx.storage.transactionSync(() => {
        this.sql.exec('DELETE FROM items')
        this.sql.exec('DELETE FROM lists')
        for (const l of body.lists!) {
          this.sql.exec(
            'INSERT INTO lists (id, title, updated_at) VALUES (?, ?, ?)',
            id(l.id), str(l.title ?? '', LIMITS.title, 'title'), Number(l.updated_at) || 0,
          )
        }
        for (const i of body.items!) {
          this.sql.exec(
            `INSERT INTO items (list_id, id, name, is_bought, sort_order, updated_at) VALUES (?, ?, ?, ?, ?, ?)`,
            id(i.list_id, 'list_id'), id(i.id), str(i.name ?? '', LIMITS.name, 'name'),
            i.is_bought ? 1 : 0, Number(i.sort_order) || 0, Number(i.updated_at) || 0,
          )
        }
      })
      this.broadcast(null)
      return json({ lists: body.lists.length, items: body.items.length })
    }

    throw new HttpError(404, 'Not found')
  }
}
