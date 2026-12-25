<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { safeRedirect } from '~/utils/auth'
import { CLOUD_AUTH_ENABLED, useCloudHealth } from '~/composables/usePocketBase'
import { useAuth } from '~/composables/useAuth'
import { useHead } from '~/composables/useHead'

useHead({ title: 'Sign in — Fleuris' })

type AuthMode = 'cloud' | 'local'

const route = useRoute()
const router = useRouter()
const { signIn, signInLocal, isConfigured, isAuthenticated } = useAuth()
const cloudHealth = useCloudHealth()

const mode = ref<AuthMode>('cloud')
const cloudDown = computed(() => !CLOUD_AUTH_ENABLED || cloudHealth.status.value === 'down')
const redirect = computed(() => safeRedirect(route.query.redirect))

const initialEmail = Array.isArray(route.query.email) ? route.query.email[0] : route.query.email

const cloudForm = reactive({
  email: typeof initialEmail === 'string' ? initialEmail : '',
  password: '',
})

const localForm = reactive({
  name: '',
})

const showPassword = ref(false)
const error = ref('')
const submitting = ref(false)

const tabActiveClass = 'rounded-md bg-white/[0.07] px-2 py-2 text-center font-medium text-white'
const tabIdleClass = 'rounded-md px-2 py-2 text-center text-white/40 transition-colors hover:text-white'

onMounted(() => {
  if (isAuthenticated.value) {
    void router.replace(redirect.value)
  } else if (CLOUD_AUTH_ENABLED && mode.value === 'cloud') {
    void cloudHealth.check()
  }
})

function selectMode(next: AuthMode) {
  mode.value = next
  error.value = ''

  if (next === 'cloud' && CLOUD_AUTH_ENABLED && cloudHealth.status.value === 'unknown') {
    void cloudHealth.check()
  }
}

async function submitCloud() {
  if (submitting.value) return

  error.value = ''

  if (!isConfigured.value) {
    error.value = 'Cloud accounts are not configured.'
    return
  }

  if (!cloudForm.email.trim() || !cloudForm.password) {
    error.value = 'Enter your email and password to continue.'
    return
  }

  submitting.value = true
  try {
    await signIn({ email: cloudForm.email, password: cloudForm.password })
    await router.replace(redirect.value)
  } catch (issue) {
    error.value = issue instanceof Error ? issue.message : 'Could not sign in.'
  } finally {
    submitting.value = false
  }
}

async function submitLocal() {
  if (submitting.value) return

  error.value = ''

  if (!localForm.name.trim()) {
    error.value = 'Enter a name to finish setting up your local account.'
    return
  }

  submitting.value = true
  try {
    await signInLocal({ name: localForm.name })
    await router.replace(redirect.value)
  } catch (issue) {
    error.value = issue instanceof Error ? issue.message : 'Could not set up your local account.'
  } finally {
    submitting.value = false
  }
}

function submit() {
  if (mode.value === 'cloud') void submitCloud()
  else void submitLocal()
}
</script>

<template>
  <AuthShell
    eyebrow="FLEURIS / SIGN IN"
    variant="signin"
    title="Welcome back."
    subtitle="Sign in to sync your workspace, or continue with a local account on this device."
  >
    <div class="mb-6 grid grid-cols-2 rounded-lg border border-white/[0.07] bg-white/[0.02] p-1 text-[11px]">
      <button type="button" :class="mode === 'cloud' ? tabActiveClass : tabIdleClass" @click="selectMode('cloud')">
        Cloud account
      </button>
      <button type="button" :class="mode === 'local' ? tabActiveClass : tabIdleClass" @click="selectMode('local')">
        Local account
      </button>
    </div>

    <AuthMaintenance v-if="mode === 'cloud' && cloudDown" @select-local="selectMode('local')" />

    <template v-else-if="mode === 'cloud'">
      <UiFormMessage v-if="error" class="mb-5">
        {{ error }}
      </UiFormMessage>

      <form class="space-y-4" @submit.prevent="submit">
        <div>
          <UiFieldLabel for="login-email">Email</UiFieldLabel>
          <UiInput
            id="login-email"
            v-model="cloudForm.email"
            type="email"
            autocomplete="email"
            inputmode="email"
            placeholder="you@example.com"
          />
        </div>

        <div>
          <div class="mb-1.5 flex items-center justify-between">
            <UiFieldLabel for="login-password" class="!mb-0">Password</UiFieldLabel>
            <span class="text-[10px] text-white/25">6+ characters</span>
          </div>
          <div class="relative">
            <UiInput
              id="login-password"
              v-model="cloudForm.password"
              :type="showPassword ? 'text' : 'password'"
              autocomplete="current-password"
              placeholder="Your password"
              class="pr-12"
            />
            <button
              type="button"
              class="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-2 text-white/30 transition-colors hover:bg-white/[0.06] hover:text-white"
              :aria-label="showPassword ? 'Hide password' : 'Show password'"
              @click="showPassword = !showPassword"
            >
              <svg v-if="showPassword" class="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.7" d="M3 3l18 18M10.6 10.7a2 2 0 0 0 2.7 2.7M9.9 5.2A10.5 10.5 0 0 1 12 5c5.4 0 9 4.5 9 7 0 .9-.4 2-1.2 3.1M6.2 6.3C4.2 7.7 3 9.8 3 12c0 2.5 3.6 7 9 7 1.2 0 2.3-.2 3.3-.6" />
              </svg>
              <svg v-else class="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.7" d="M3 12s3.6-7 9-7 9 7 9 7-3.6 7-9 7-9-7-9-7Z" />
                <circle cx="12" cy="12" r="2.5" stroke-width="1.7" />
              </svg>
            </button>
          </div>
        </div>

        <UiButton type="submit" :loading="submitting" :disabled="!isConfigured" block size="form">
          {{ submitting ? 'Signing in…' : 'Sign in' }}
        </UiButton>
      </form>
    </template>

    <template v-else>
      <div class="mb-5 rounded-lg border border-white/[0.08] bg-white/[0.02] px-4 py-3">
        <p class="text-[11px] font-medium text-white/75">Local workspace</p>
        <p class="mt-1 text-[10.5px] leading-relaxed text-white/35">
          Your name and graphs stay on this device. No email, no password, no cloud copy.
        </p>
      </div>

      <UiFormMessage v-if="error" class="mb-5">
        {{ error }}
      </UiFormMessage>

      <form class="space-y-4" @submit.prevent="submit">
        <div>
          <UiFieldLabel for="local-name">Your name</UiFieldLabel>
          <UiInput
            id="local-name"
            v-model="localForm.name"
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
    </template>
  </AuthShell>
</template>
