// Entry Worker. Static assets (the Nuxt SPA) are served by the assets binding
// before this code runs; only /api/* and /ws reach it (see wrangler.jsonc).
// Everything else lives in a single Durable Object, which holds all data,
// users and sessions, and keeps the WebSocket connections for live sync.

export { Store } from './store'

export default {
  async fetch(request, env): Promise<Response> {
    const url = new URL(request.url)
    if (url.pathname.startsWith('/api/') || url.pathname === '/ws') {
      const stub = env.STORE.get(env.STORE.idFromName('main'))
      return stub.fetch(request)
    }
    return env.ASSETS.fetch(request)
  },
} satisfies ExportedHandler<Env>
