// Session auth against the Worker. The session lives in an HttpOnly cookie,
// so the client only knows whether /api/me says it's signed in.

interface User { email: string }

const LAST_EMAIL_KEY = 'lists-last-email'

export function useAuth() {
  const user = useState<User | null>('auth-user', () => null)
  const checked = useState('auth-checked', () => false)

  async function refresh(): Promise<User | null> {
    try {
      user.value = await $fetch<User>('/api/me')
      try { localStorage.setItem(LAST_EMAIL_KEY, user.value.email) } catch {}
    } catch (err: any) {
      const status = err?.response?.status
      if (status === 401) {
        user.value = null
      } else {
        // Offline or server unreachable: trust the last known sign-in so the
        // installed app still opens with cached data. The WebSocket will tell
        // us if the session turns out to be invalid.
        let email: string | null = null
        try { email = localStorage.getItem(LAST_EMAIL_KEY) } catch {}
        user.value = email ? { email } : null
      }
    }
    checked.value = true
    return user.value
  }

  async function login(email: string, password: string) {
    user.value = await $fetch<User>('/api/login', { method: 'POST', body: { email, password } })
    checked.value = true
    try { localStorage.setItem(LAST_EMAIL_KEY, user.value.email) } catch {}
  }

  function forget() {
    user.value = null
    try { localStorage.removeItem(LAST_EMAIL_KEY) } catch {}
    useStore().disconnect({ clear: true })
  }

  async function logout() {
    await $fetch('/api/logout', { method: 'POST' }).catch(() => {})
    forget()
  }

  return { user, checked, refresh, login, logout, forget }
}
