#!/usr/bin/env node
// One-off: export lists and items from Firestore into the import format.
//
//   npm i --no-save firebase-admin
//   node scripts/export-firestore.mjs /path/to/service-account.json [out.json]
//   npm run admin -- import firestore-export.json [--local]
//
// Keeps Firestore document ids, so existing /lists/<id> URLs keep working.

import { readFileSync, writeFileSync } from 'node:fs'
import { initializeApp, cert } from 'firebase-admin/app'
import { getFirestore, Timestamp } from 'firebase-admin/firestore'

const [keyPath, out = 'firestore-export.json'] = process.argv.slice(2)
if (!keyPath) {
  console.error('Usage: node scripts/export-firestore.mjs <service-account.json> [out.json]')
  process.exit(1)
}

initializeApp({ credential: cert(JSON.parse(readFileSync(keyPath, 'utf8'))) })
const db = getFirestore()

const millis = v => (v instanceof Timestamp ? v.toMillis() : typeof v === 'number' ? v : 0)

const lists = []
const items = []
const listSnap = await db.collection('lists').get()
for (const doc of listSnap.docs) {
  const d = doc.data()
  lists.push({ id: doc.id, title: String(d.title ?? ''), updated_at: millis(d.updated_at) })
  const itemSnap = await doc.ref.collection('items').get()
  for (const it of itemSnap.docs) {
    const i = it.data()
    items.push({
      list_id: doc.id,
      id: it.id,
      name: String(i.name ?? ''),
      is_bought: i.is_bought === true,
      sort_order: Number(i.sort_order) || 0,
      updated_at: millis(i.updated_at),
    })
  }
}

writeFileSync(out, JSON.stringify({ exported_at: Date.now(), lists, items }, null, 2))
console.log(`Exported ${lists.length} lists and ${items.length} items to ${out}.`)
