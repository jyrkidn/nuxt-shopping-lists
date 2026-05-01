interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

const STORAGE_KEY = 'lists-install-dismissed'

export function useInstallPrompt() {
  const promptEvent = ref<BeforeInstallPromptEvent | null>(null)
  const installed = ref(false)
  const dismissed = ref(false)
  const isIos = ref(false)
  const isStandalone = ref(false)

  function capture(e: Event) {
    e.preventDefault()
    promptEvent.value = e as BeforeInstallPromptEvent
  }

  function onInstalled() {
    installed.value = true
    promptEvent.value = null
  }

  onMounted(() => {
    dismissed.value = localStorage.getItem(STORAGE_KEY) === '1'

    isStandalone.value =
      window.matchMedia('(display-mode: standalone)').matches ||
      // iOS Safari standalone flag (non-standard)
      (window.navigator as Navigator & { standalone?: boolean }).standalone === true

    const ua = window.navigator.userAgent
    isIos.value =
      /iPad|iPhone|iPod/.test(ua) && !/(CriOS|FxiOS|EdgiOS)/.test(ua)

    window.addEventListener('beforeinstallprompt', capture)
    window.addEventListener('appinstalled', onInstalled)
  })

  onUnmounted(() => {
    window.removeEventListener('beforeinstallprompt', capture)
    window.removeEventListener('appinstalled', onInstalled)
  })

  const canPrompt = computed(() => promptEvent.value !== null)

  const shouldShow = computed(() => {
    if (installed.value || isStandalone.value || dismissed.value) return false
    return canPrompt.value || isIos.value
  })

  async function install() {
    const e = promptEvent.value
    if (!e) return
    await e.prompt()
    const { outcome } = await e.userChoice
    if (outcome === 'accepted') installed.value = true
    promptEvent.value = null
  }

  function dismiss() {
    dismissed.value = true
    localStorage.setItem(STORAGE_KEY, '1')
  }

  return { shouldShow, canPrompt, isIos, install, dismiss }
}
