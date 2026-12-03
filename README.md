# Nuxt Shopping Lists

Nuxt 4 SPA with Tailwind 4, running on Cloudflare Workers. A single Durable Object (SQLite) holds all lists, items, users and sessions, and pushes changes to every open app over WebSockets for live sync.

## Requirements

- Node.js **22.12+** (Wrangler requirement; `.node-version` pins 24)
- A Cloudflare account (`npx wrangler login`)

## How it fits together

| Path | What |
|---|---|
| `worker/index.ts` | Entry Worker; forwards `/api/*` and `/ws` to the Durable Object. Everything else is static assets. |
| `worker/store.ts` | The `Store` Durable Object: schema, auth, WebSocket sync, admin API. |
| `shared/protocol.ts` | Message types shared by Worker and client. |
| `composables/useStore.ts` | Client store: WebSocket, optimistic updates, offline cache. |
| `composables/useAuth.ts` | Login, logout, session check. |
| `scripts/admin.mjs` | CLI for users, backups and imports. |

Auth: email + password, PBKDF2-hashed, session in an `HttpOnly; Secure; SameSite=Strict` cookie (90 days, sliding). Login is limited to 5 attempts per email and 20 per IP per 15 minutes. No sign-up: users are managed with the admin CLI.

## Development

```bash
npm install
npm run dev:worker   # Worker on http://localhost:8787
npm run dev          # Nuxt on http://localhost:3000 (in a second terminal)
```

Local secrets live in `.dev.vars` (gitignored):

```
ADMIN_SECRET=<long random string>
ALLOWED_ORIGINS=http://localhost:3000
```

Create a local user: `npm run admin -- user:add you@example.com --local`

To test the production build locally: `npm run preview` (builds, then serves everything from the Worker on port 8787).

## Deploy

```bash
npx wrangler secret put ADMIN_SECRET   # once
npm run deploy                         # nuxt generate && wrangler deploy
```

For the admin CLI against production, put this in `.env` (gitignored):

```
APP_URL=https://lists.jyrki.dev
ADMIN_SECRET=<same value as the Worker secret>
```

## Managing users

```bash
npm run admin -- users                     # list users and active sessions
npm run admin -- user:add <email>          # create, or set a new password (signs out everywhere)
npm run admin -- user:remove <email>       # delete user and end their sessions
npm run admin -- sessions:revoke <email>   # sign out everywhere
npm run admin -- export [file]             # backup of all lists and items
npm run admin -- import <file> [--replace] # restore / migrate
```

Add `--local` to any command to target `wrangler dev`. Passwords must be at least 12 characters.

## Migrating from Firebase

```bash
npm i --no-save firebase-admin
node scripts/export-firestore.mjs /path/to/service-account.json   # → firestore-export.json
npm run admin -- import firestore-export.json
```

Firestore document ids are kept, so existing `/lists/<id>` URLs keep working.
