<template>
  <main class="flex h-full w-full items-center justify-center bg-(--bg) p-6 text-(--ink) font-sans antialiased">
    <div class="flex w-full max-w-[380px] flex-col gap-7">
      <header>
        <h1 class="m-0 font-display text-[36px] font-medium leading-none tracking-[-0.03em]">
          Lists
        </h1>
        <p class="mt-2.5 text-sm tracking-[-0.005em] text-(--ink-muted)">
          Sign in to pick up where you left off.
        </p>
      </header>

      <form class="flex flex-col" @submit.prevent="login">
        <label class="flex items-baseline gap-2.5 border-b border-(--line) py-3.5">
          <span class="w-16 shrink-0 font-mono text-[11px] uppercase tracking-[0.04em] text-(--ink-faint)">
            Email
          </span>
          <span
            class="relative -top-[3px] min-w-[12px] flex-[0_0_12px] border-b-[1.5px] border-dotted border-(--line-strong)"
            aria-hidden="true"
          />
          <input
            v-model="state.email"
            type="email"
            placeholder="you@example.com"
            autocomplete="email"
            class="min-w-0 flex-1 appearance-none border-0 bg-transparent text-right text-[15px] text-(--ink) outline-none placeholder:text-(--ink-faint)"
          />
        </label>

        <label class="flex items-baseline gap-2.5 border-b border-(--line) py-3.5">
          <span class="w-16 shrink-0 font-mono text-[11px] uppercase tracking-[0.04em] text-(--ink-faint)">
            Password
          </span>
          <span
            class="relative -top-[3px] min-w-[12px] flex-[0_0_12px] border-b-[1.5px] border-dotted border-(--line-strong)"
            aria-hidden="true"
          />
          <input
            v-model="state.password"
            type="password"
            placeholder="••••••••"
            autocomplete="current-password"
            class="min-w-0 flex-1 appearance-none border-0 bg-transparent text-right text-[15px] text-(--ink) outline-none placeholder:text-(--ink-faint)"
          />
        </label>

        <div class="mt-[22px]">
          <button
            type="submit"
            :disabled="state.loading"
            class="inline-flex w-full cursor-default items-center justify-center gap-2 rounded-xl border-0 bg-(--ink) px-5 py-3 text-[15px] font-medium tracking-[-0.005em] text-(--bg) shadow-[0_6px_18px_rgb(0_0_0/0.10),_0_1px_2px_rgb(0_0_0/0.06)] disabled:opacity-60"
          >
            <template v-if="state.loading">Signing in…</template>
            <template v-else>
              Sign in
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M5 12h14M13 6l6 6-6 6"/>
              </svg>
            </template>
          </button>
          <p v-if="state.error" class="mt-2.5 text-[13px] text-(--danger)">
            {{ state.error }}
          </p>
        </div>
      </form>
    </div>
  </main>
</template>

<script setup>
useHead({ title: 'Sign in' })

const auth = useAuth()
const route = useRoute()

const state = reactive({ email: '', password: '', error: '', loading: false })

const login = async () => {
  state.error = ''
  state.loading = true
  try {
    await auth.login(state.email, state.password)
    const redirect = typeof route.query.redirect === 'string' && route.query.redirect.startsWith('/')
      && !route.query.redirect.startsWith('//')
      ? route.query.redirect
      : '/'
    await navigateTo(redirect)
  } catch (error) {
    state.error = error?.data?.error
      ?? (error?.response ? 'Something went wrong. Please try again.' : 'Could not reach the server. Check your connection.')
  } finally {
    state.loading = false
  }
}
</script>
