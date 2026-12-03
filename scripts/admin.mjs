#!/usr/bin/env node
// Admin CLI for the Lists Worker.
//
//   npm run admin -- users                     list users
//   npm run admin -- user:add <email>          create a user, or set a new password
//   npm run admin -- user:remove <email>       delete a user and end their sessions
//   npm run admin -- sessions:revoke <email>   sign a user out everywhere
//   npm run admin -- export [file]             download all lists and items (backup)
//   npm run admin -- import <file> [--replace] load lists and items from a file
//
// Targets production by default, using APP_URL and ADMIN_SECRET from .env.
// Add --local to target `wrangler dev` (http://localhost:8787, secret from .dev.vars).

import { readFileSync, writeFileSync, existsSync } from 'node:fs'
import { createInterface } from 'node:readline'

function readEnvFile(path) {
  if (!existsSync(path)) return {}
  const out = {}
  for (const line of readFileSync(path, 'utf8').split('\n')) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/)
    if (m) out[m[1]] = m[2].replace(/^["']|["']$/g, '')
  }
  return out
}

const args = process.argv.slice(2)
const local = args.includes('--local')
const replace = args.includes('--replace')
const [command, arg] = args.filter(a => !a.startsWith('--'))

const env = local ? readEnvFile('.dev.vars') : { ...readEnvFile('.env'), ...process.env }
const baseUrl = local ? 'http://localhost:8787' : env.APP_URL
const secret = env.ADMIN_SECRET

if (!command) {
  console.log(readFileSync(new URL(import.meta.url), 'utf8').split('\n').slice(2, 13).map(l => l.replace(/^\/\/ ?/, '')).join('\n'))
  process.exit(0)
}
if (!baseUrl || !secret) {
  console.error(local
    ? 'ADMIN_SECRET missing from .dev.vars'
    : 'Set APP_URL and ADMIN_SECRET in .env (or pass --local)')
  process.exit(1)
}

async function api(method, path, body) {
  const res = await fetch(new URL(path, baseUrl), {
    method,
    headers: { Authorization: `Bearer ${secret}`, ...(body ? { 'Content-Type': 'application/json' } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) {
    console.error(`Error ${res.status}: ${data.error ?? res.statusText}`)
    process.exit(1)
  }
  return data
}

function promptHidden(question) {
  return new Promise((resolve) => {
    const rl = createInterface({ input: process.stdin, output: process.stdout, terminal: true })
    rl._writeToOutput = (s) => { if (s.includes(question)) rl.output.write(s) }
    rl.question(question, (answer) => {
      rl.close()
      process.stdout.write('\n')
      resolve(answer)
    })
  })
}

function requireEmail() {
  if (!arg) {
    console.error(`Usage: npm run admin -- ${command} <email>`)
    process.exit(1)
  }
  return arg
}

switch (command) {
  case 'users': {
    const { users } = await api('GET', '/api/admin/users')
    if (!users.length) console.log('No users yet.')
    for (const u of users) {
      console.log(`${u.email}  (created ${new Date(u.created_at).toISOString().slice(0, 10)}, ${u.active_sessions} active session(s))`)
    }
    break
  }
  case 'user:add': {
    const email = requireEmail()
    const password = process.env.NEW_PASSWORD ?? await promptHidden(`Password for ${email}: `)
    if (!process.env.NEW_PASSWORD) {
      const again = await promptHidden('Repeat password: ')
      if (again !== password) {
        console.error('Passwords do not match.')
        process.exit(1)
      }
    }
    const res = await api('PUT', '/api/admin/users', { email, password })
    console.log(res.created ? `Created ${res.email}.` : `Updated password for ${res.email} (signed out everywhere).`)
    break
  }
  case 'user:remove': {
    const email = requireEmail()
    const res = await api('DELETE', `/api/admin/users?email=${encodeURIComponent(email)}`)
    console.log(`Removed ${res.email}; ended ${res.revokedSessions} session(s).`)
    break
  }
  case 'sessions:revoke': {
    const email = requireEmail()
    const res = await api('POST', `/api/admin/sessions/revoke?email=${encodeURIComponent(email)}`)
    console.log(`Ended ${res.revokedSessions} session(s) for ${res.email}.`)
    break
  }
  case 'export': {
    const data = await api('GET', '/api/admin/export')
    const file = arg ?? `lists-backup-${new Date().toISOString().slice(0, 10)}.json`
    writeFileSync(file, JSON.stringify(data, null, 2))
    console.log(`Wrote ${data.lists.length} lists and ${data.items.length} items to ${file}.`)
    break
  }
  case 'import': {
    if (!arg) {
      console.error('Usage: npm run admin -- import <file> [--replace]')
      process.exit(1)
    }
    const data = JSON.parse(readFileSync(arg, 'utf8'))
    const res = await api('POST', '/api/admin/import', { lists: data.lists, items: data.items, replace })
    console.log(`Imported ${res.lists} lists and ${res.items} items into ${baseUrl}.`)
    break
  }
  default:
    console.error(`Unknown command: ${command}`)
    process.exit(1)
}
