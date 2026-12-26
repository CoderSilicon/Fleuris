<script setup lang="ts">
import { computed, nextTick, onMounted, reactive, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ArrowRight } from '@lucide/vue'
import { safeRedirect } from '~/utils/auth'
import { CLOUD_AUTH_ENABLED, useCloudHealth } from '~/composables/usePocketBase'
import { useAuth } from '~/composables/useAuth'


type AuthMode = 'cloud' | 'local'

const route = useRoute()
const router = useRouter()
const { signIn, signInLocal, isConfigured, isAuthenticated } = useAuth()
const cloudHealth = useCloudHealth()

const mode = ref<AuthMode>('local')
const cloudEnabled = computed(() => CLOUD_AUTH_ENABLED && isConfigured.value)
const cloudDown = computed(
  () => mode.value === 'cloud' && (!isConfigured.value || cloudHealth.status.value === 'down'),
)
const redirect = computed(() => safeRedirect(route.query.redirect))

const cloudForm = reactive({
  email: '',
  password: '',
})

const localForm = reactive({
  name: '',
})

const error = ref('')
const submitting = ref(false)

const localInput = ref<HTMLInputElement | null>(null)
const emailInput = ref<HTMLInputElement | null>(null)

const footerNote = computed(() =>
  mode.value === 'local'
    ? 'Local-first · Your data stays on this device'
    : 'Cloud sync · Fleuris',
)

onMounted(() => {
  if (isAuthenticated.value) {
    void router.replace(redirect.value)
    return
  }
  void nextTick(() => localInput.value?.focus())
})

watch(
  () => mode.value,
  async (next) => {
    error.value = ''
    if (next === 'cloud' && isConfigured.value && cloudHealth.status.value === 'unknown') {
      await cloudHealth.check()
    }
    await nextTick()
    if (next === 'local') localInput.value?.focus()
    else emailInput.value?.focus()
  },
)

function selectMode(next: AuthMode) {
  if (next === mode.value) return
  mode.value = next
  if (next === 'cloud' && isConfigured.value && cloudHealth.status.value === 'down') {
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
  <div class="flex h-full min-h-0 text-[#dcddde] geist-400">
    <div class="flex min-w-0 flex-1 flex-col">

      <main class="relative flex min-h-0 flex-1 overflow-y-auto px-5 py-12 sm:px-8 sm:py-16 lg:px-12">
        <!-- Graph view backdrop -->
        <svg aria-hidden="true" viewBox="0 0 400 400"
          class="pointer-events-none absolute -right-24 top-0 hidden h-[480px] w-[480px] opacity-40 lg:block xl:-right-12 xl:h-[540px] xl:w-[540px]">
          <g stroke="#ffffff" stroke-opacity="0.09">
            <path fill="none"
              d="M200 190 L110 110 M200 190 L300 120 M200 190 L130 290 M200 190 L290 280 M200 190 L200 70 M110 110 L45 150 M110 110 L90 40 M300 120 L360 70 M300 120 L370 190 M130 290 L60 330 M290 280 L330 360 M290 280 L370 190 M200 70 L90 40" />
          </g>

          <g fill="#8a8a8a">
            <circle cx="90" cy="40" r="3" />
            <circle cx="45" cy="150" r="4" />
            <circle cx="360" cy="70" r="3" />
            <circle cx="370" cy="190" r="5" />
            <circle cx="60" cy="330" r="3" />
            <circle cx="330" cy="360" r="4" />
            <circle cx="200" cy="70" r="6" />
            <circle cx="130" cy="290" r="6" />
            <circle cx="290" cy="280" r="7" />
          </g>

          <g fill="#8b7cf6">
            <circle cx="200" cy="190" r="11" />
            <circle cx="110" cy="110" r="7" />
            <circle cx="300" cy="120" r="8" />
          </g>
        </svg>

        <!-- Page -->
        <div class="relative m-auto w-full max-w-[440px] py-6 sm:py-10">

          <!-- Heading -->
          <header class="mb-10 sm:mb-12">
            <h1 class="text-[30px] font-medium leading-[1.15] tracking-[-0.04em] text-white sm:text-[38px]">
              {{ mode === 'local' ? 'Welcome to Fleuris.' : 'Welcome back.' }}
            </h1>

            <p class="mt-4 max-w-[380px] text-[13px] leading-[1.9] text-white/45 sm:text-[14px]">
              {{
                mode === 'local'
                  ? 'Create an account on this device. Your graphs stay right here.'
                  : 'Sync your graphs across devices with your PocketBase account.'
              }}
            </p>
          </header>

          <!-- View switcher -->
          <div class="mb-8">
            <div class="flex gap-7 border-b border-white/[0.08] text-[13px]">
              <button type="button" class="-mb-px border-b-2 pb-3 transition-colors duration-200" :class="mode === 'local'
                ? 'border-white text-white'
                : 'border-transparent text-white/40 hover:text-white/70'" :aria-pressed="mode === 'local'"
                @click="selectMode('local')">
                Local
              </button>

              <button v-if="cloudEnabled" type="button" class="-mb-px border-b-2 pb-3 transition-colors duration-200"
                :class="mode === 'cloud'
                  ? 'border-white text-white'
                  : 'border-transparent text-white/40 hover:text-white/70'" :aria-pressed="mode === 'cloud'"
                @click="selectMode('cloud')">
                Cloud
              </button>
            </div>
          </div>

          <!-- Form -->

          <!-- Form -->

          <!-- Form -->
          <form @submit.prevent="submit">

            <!-- Local account -->
            <div v-if="mode === 'local'" class="space-y-5">

              <div class="flex min-w-0 items-center gap-4 py-3">

                <label for="local-name" class="flex w-[112px] shrink-0 items-center gap-2 text-[12px] text-white/40">
                  <span class="font-mono text-[14px] text-white/30">Aa</span>
                  Your name
                </label>

                <input id="local-name" ref="localInput" v-model="localForm.name" type="text" autocomplete="name"
                  maxlength="60" placeholder="What should we call you?"
                  class="min-w-0 flex-1 border-b border-white/[0.08] bg-transparent px-0 py-2 text-[13px] text-white outline-none transition-colors placeholder:text-white/25 focus:border-[#8b7cf6]/60" />

              </div>
            </div>

            <!-- Cloud account -->
            <div v-else class="space-y-5">

              <div class="flex min-w-0 items-center gap-4 py-3">

                <label for="login-email" class="flex w-[112px] shrink-0 items-center gap-2 text-[12px] text-white/40">
                  <span class="font-mono text-[14px] text-white/30">@</span>
                  Email
                </label>

                <input id="login-email" ref="emailInput" v-model="cloudForm.email" type="email" autocomplete="email"
                  inputmode="email" placeholder="you@example.com"
                  class="min-w-0 flex-1 border-b border-white/[0.08] bg-transparent px-0 py-2 text-[13px] text-white outline-none transition-colors placeholder:text-white/25 focus:border-[#869eff]/60" />

              </div>

              <div class="flex min-w-0 items-center gap-4 py-3">

                <label for="login-password"
                  class="flex w-[112px] shrink-0 items-center gap-2 text-[12px] text-white/40">
                  <span class="font-mono text-[14px] text-white/30">✱</span>
                  Password
                </label>

                <input id="login-password" v-model="cloudForm.password" type="password" autocomplete="current-password"
                  placeholder="Your password"
                  class="min-w-0 flex-1 border-b border-white/[0.08] bg-transparent px-0 py-2 text-[13px] text-white outline-none transition-colors placeholder:text-white/25 focus:border-[#869eff]/60" />

              </div>

            </div>

            <!-- Error -->
            <p v-if="error" role="alert"
              class="mt-6 rounded-md border border-red-400/10 bg-red-500/[0.07] px-4 py-3 text-[12px] leading-relaxed text-red-300">
              ⚠️ {{ error }}
            </p>

            <!-- Submit -->
            <div class="mt-9">
              <UiButton type="submit" :loading="submitting" block size="form"
                class="!bg-[#A8B9FF] !text-[#171923] hover:!bg-[#B9C7FF]">
                <template v-if="!submitting">
                  {{ mode === 'local' ? 'Continue to dashboard' : 'Sign in' }}
                  <ArrowRight class="h-4 w-4" :stroke-width="2" />
                </template>

                <template v-else>
                  {{ mode === 'local' ? 'Opening workspace…' : 'Signing in…' }}
                </template>
              </UiButton>
            </div>

          </form>



          <!-- Footer -->
          <div class="mt-9 border-t border-white/[0.07] pt-6 text-[12px] leading-[1.9] text-white/40">
            <template v-if="mode === 'local'">
              <p v-if="cloudEnabled">
                Already have an account?

                <button type="button"
                  class="ml-1 text-[#869eff] underline-offset-4 transition-colors hover:text-[#b0beff] hover:underline"
                  @click="selectMode('cloud')">
                  Sign in with cloud
                </button>
              </p>
            </template>

            <template v-else>
              <p v-if="cloudDown">
                Cloud isn't available right now.

                <button type="button"
                  class="ml-1 text-[#869eff] underline-offset-4 transition-colors hover:text-[#b0beff] hover:underline"
                  @click="selectMode('local')">
                  Use local account
                </button>
              </p>

              <button v-else-if="cloudEnabled" type="button"
                class="text-[#869eff] underline-offset-4 transition-colors hover:text-[#b0beff] hover:underline"
                @click="selectMode('local')">
                Use a local account instead
              </button>
            </template>
          </div>

        </div>
      </main>
    </div>
  </div>
</template>
