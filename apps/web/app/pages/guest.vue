<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import { safeRedirect } from '~/utils/auth'

useHead({ title: 'Guest access — Fleuris' })

const route = useRoute()
const router = useRouter()
const { signInLocal, isAuthenticated } = useAuth()

const redirect = computed(() => safeRedirect(route.query.redirect))
const redirectQuery = computed(() => (route.query.redirect ? { redirect: String(route.query.redirect) } : {}))
const cloudLink = computed(() => ({ path: '/login', query: redirectQuery.value }))
const signupLink = computed(() => ({ path: '/signup', query: redirectQuery.value }))

const form = reactive({
  name: '',
})

const error = ref('')
const submitting = ref(false)

onMounted(() => {
  if (isAuthenticated.value) router.replace(redirect.value)
})

async function submit() {
  if (submitting.value) return

  error.value = ''

  if (!form.name.trim()) {
    error.value = 'Enter a name to finish setting up your local account.'
    return
  }

  submitting.value = true
  try {
    await signInLocal({ name: form.name })
    await router.replace(redirect.value)
  } catch (issue) {
    error.value = issue instanceof Error ? issue.message : 'Could not set up your local account.'
  } finally {
    submitting.value = false
  }
}
</script>

<template>
  <AuthShell
    variant="guest"
    title="Create your own void."
    subtitle="Master it in incognito. Your name and graphs stay in this browser — no email, no password, no cloud copy."
  >
    <div class="mb-5 rounded-lg border border-white/[0.08] bg-white/[0.02] px-4 py-3">
      <p class="text-[11px] font-medium text-white/75">Guest workspace</p>
      <p class="mt-1 text-[10.5px] leading-relaxed text-white/35">
        Your name and graphs stay in this browser. No email, no password, no cloud copy.
      </p>
    </div>

    <UiFormMessage v-if="error" class="mb-5">
      {{ error }}
    </UiFormMessage>

    <form class="space-y-4" @submit.prevent="submit">
      <div>
        <UiFieldLabel for="guest-name">Your name</UiFieldLabel>
        <UiInput
          id="guest-name"
          v-model="form.name"
          type="text"
          autocomplete="name"
          maxlength="60"
          placeholder="What should we call you?"
        />
      </div>

      <UiButton type="submit" :loading="submitting" block size="form">
        {{ submitting ? 'Setting up…' : 'Continue to dashboard' }}
      </UiButton>
    </form>

    <p class="mt-5 text-center text-[11px] text-white/35">
      Want sync instead?
      <NuxtLink :to="cloudLink" class="font-medium text-[#A8B9FF] transition-colors hover:text-white">
        Use a cloud account
      </NuxtLink>
      <span class="mx-1.5 text-white/20">·</span>
      <NuxtLink :to="signupLink" class="font-medium text-[#A8B9FF] transition-colors hover:text-white">
        Create cloud account
      </NuxtLink>
    </p>
  </AuthShell>
</template>
