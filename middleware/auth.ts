export default defineNuxtRouteMiddleware(async (to) => {
  const auth = useAuth()
  const user = auth.checked.value ? auth.user.value : await auth.refresh()

  if (!user) {
    return navigateTo({ path: '/login', query: { redirect: to.fullPath } })
  }

  useStore().connect(() => {
    auth.forget()
    navigateTo({ path: '/login', query: { redirect: useRoute().fullPath } })
  })
})
