// Password hashing and token helpers, built on Web Crypto.
//
// Workers caps PBKDF2 at 100,000 iterations, so that's what we use. The
// iteration count is stored in the hash string, so it can be raised later
// without invalidating existing hashes.

const PBKDF2_ITERATIONS = 100_000
const encoder = new TextEncoder()

function toBase64(bytes: Uint8Array): string {
  let s = ''
  for (const b of bytes) s += String.fromCharCode(b)
  return btoa(s)
}

function fromBase64(value: string): Uint8Array {
  const s = atob(value)
  const out = new Uint8Array(s.length)
  for (let i = 0; i < s.length; i++) out[i] = s.charCodeAt(i)
  return out
}

function toBase64Url(bytes: Uint8Array): string {
  return toBase64(bytes).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

async function pbkdf2(password: string, salt: Uint8Array, iterations: number): Promise<Uint8Array> {
  const key = await crypto.subtle.importKey('raw', encoder.encode(password), 'PBKDF2', false, ['deriveBits'])
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations }, key, 256)
  return new Uint8Array(bits)
}

export function timingSafeEqual(a: Uint8Array, b: Uint8Array): boolean {
  if (a.byteLength !== b.byteLength) return false
  return crypto.subtle.timingSafeEqual(a, b)
}

export async function hashPassword(password: string): Promise<string> {
  const salt = crypto.getRandomValues(new Uint8Array(16))
  const hash = await pbkdf2(password, salt, PBKDF2_ITERATIONS)
  return `pbkdf2_sha256$${PBKDF2_ITERATIONS}$${toBase64(salt)}$${toBase64(hash)}`
}

export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const [scheme, iter, salt, hash] = stored.split('$')
  if (scheme !== 'pbkdf2_sha256' || !iter || !salt || !hash) return false
  const iterations = Number(iter)
  if (!Number.isInteger(iterations) || iterations < 1 || iterations > PBKDF2_ITERATIONS) return false
  const actual = await pbkdf2(password, fromBase64(salt), iterations)
  return timingSafeEqual(actual, fromBase64(hash))
}

// A valid hash of a random password, used when the email doesn't exist so a
// failed login takes the same time either way.
let dummyHash: Promise<string> | null = null
export function getDummyHash(): Promise<string> {
  dummyHash ??= hashPassword(toBase64(crypto.getRandomValues(new Uint8Array(32))))
  return dummyHash
}

export function randomToken(bytes = 32): string {
  return toBase64Url(crypto.getRandomValues(new Uint8Array(bytes)))
}

export async function sha256Hex(value: string): Promise<string> {
  const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', encoder.encode(value)))
  return [...digest].map(b => b.toString(16).padStart(2, '0')).join('')
}

export async function secretsMatch(provided: string, expected: string): Promise<boolean> {
  // Hash both so the comparison is constant-time regardless of length.
  const [a, b] = await Promise.all([provided, expected].map(async v =>
    new Uint8Array(await crypto.subtle.digest('SHA-256', encoder.encode(v)))))
  return timingSafeEqual(a, b)
}
