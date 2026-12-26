<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { useAuth } from '~/composables/useAuth'
import { useGraphs } from '~/composables/useGraphs'
import { userDisplayName, userInitials } from '~/utils/auth'

const router = useRouter()
const { user, isLocal, isCloud, busy, signOut } = useAuth()
const { cloudStatus, cloudError, syncNow } = useGraphs()

const open = ref(false)
const root = ref<HTMLElement | null>(null)

const displayName = computed(() => userDisplayName(user.value))
const email = computed(() => user.value?.email || (isLocal.value ? 'Local account' : ''))
const initials = computed(() => userInitials(user.value))
const firstName = computed(() => displayName.value.split(/\s+/)[0] || 'Account')

const secondaryIdentity = computed(() => {
  const value = email.value.trim()
  if (!value) return ''
  if (isLocal.value && value.toLowerCase() === 'local account') return ''
  return value
})

const syncLabel = computed(() => {
  if (isLocal.value) return 'Saved on this device'
  if (cloudStatus.value === 'syncing') return 'Syncing…'
  if (cloudStatus.value === 'error') return 'Sync paused'
  if (cloudStatus.value === 'synced') return 'Synced'
  return 'Ready to sync'
})

const showSyncRow = computed(() => {
  const status = syncLabel.value.trim()
  if (!status) return false
  if (isLocal.value && !secondaryIdentity.value) return true
  return status.toLowerCase() !== secondaryIdentity.value.toLowerCase()
})

function toggle() {
  open.value = !open.value
}

function close() {
  open.value = false
}

function onPointerDown(event: PointerEvent) {
  const target = event.target as Node | null
  if (root.value && target && !root.value.contains(target)) close()
}

function onKeyDown(event: KeyboardEvent) {
  if (event.key === 'Escape') close()
}

watch(() => user.value?.id, close)

onMounted(() => {
  document.addEventListener('pointerdown', onPointerDown)
  document.addEventListener('keydown', onKeyDown)
})

onBeforeUnmount(() => {
  document.removeEventListener('pointerdown', onPointerDown)
  document.removeEventListener('keydown', onKeyDown)
})

async function handleSignOut() {
  close()
  await signOut()
  await router.replace('/login')
}

async function handleSync() {
  if (cloudStatus.value === 'syncing') return
  await syncNow()
}
</script>

<template>
  <div v-if="user?.id" ref="root" class="relative flex items-center">
    <button
      type="button"
      class="inline-flex items-center gap-2.5 rounded-full py-1 pl-1 pr-2.5 transition-colors hover:bg-white/[0.06]"
      :aria-expanded="open"
      aria-haspopup="menu"
      @click="toggle"
    >
      <span
        class="flex h-8 w-8 items-center justify-center rounded-full bg-[#A8B9FF] text-[11px] font-semibold tracking-wide text-[#0c0c0d]"
      >
        {{ initials }}
      </span>
      <span class="hidden max-w-[130px] text-left leading-tight sm:block">
        <span class="block truncate text-[11px] font-medium text-white/85">{{ firstName }}</span>
        <span class="block truncate text-[9px] text-white/40">{{ email }}</span>
      </span>
      <svg
        class="h-3 w-3 shrink-0 text-white/40 transition-transform"
        :class="open ? 'rotate-180' : ''"
        fill="none"
        stroke="currentColor"
        viewBox="0 0 24 24"
        aria-hidden="true"
      >
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="m6 9 6 6 6-6" />
      </svg>
    </button>

    <transition
      enter-active-class="transition duration-[190ms] ease-[cubic-bezier(0.22,1,0.36,1)]"
      enter-from-class="translate-y-1 scale-[0.98] opacity-0"
      leave-active-class="transition duration-[130ms] ease-in"
      leave-to-class="translate-y-1 scale-[0.98] opacity-0"
    >
      <div
        v-if="open"
        class="absolute right-0 top-full z-50 mt-2 w-[272px] overflow-hidden rounded-2xl border border-white/[0.08] bg-[#111319] shadow-2xl shadow-black/40"
        role="menu"
      >
        <div class="px-4 py-3.5">
          <div class="flex items-center gap-3">
            <span
              class="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#A8B9FF] text-[11px] font-semibold tracking-wide text-[#0c0c0d]"
            >
              {{ initials }}
            </span>
            <div class="min-w-0 flex-1">
              <p class="truncate text-[12.5px] font-medium text-white/90">
                {{ displayName || 'Your account' }}
              </p>
              <p v-if="secondaryIdentity" class="truncate text-[10.5px] text-white/40">
                {{ secondaryIdentity }}
              </p>
            </div>
          </div>

          <div v-if="showSyncRow" class="mt-2.5 flex items-center gap-1.5 text-[10px] text-white/35">
            <span
              class="h-1.5 w-1.5 rounded-full"
              :class="{
                'bg-[#34D399]': cloudStatus === 'synced',
                'bg-[#F5A623]': cloudStatus === 'error',
                'bg-[#A8B9FF] animate-pulse': cloudStatus === 'syncing',
                'bg-white/25': !['synced', 'error', 'syncing'].includes(cloudStatus),
              }"
            />
            {{ syncLabel }}
          </div>

          <p v-if="cloudError" class="mt-2 text-[10px] leading-relaxed text-amber-400/85">
            {{ cloudError }}
          </p>
        </div>

        <div class="p-1.5">
          <NuxtLink
            to="/dashboard"
            class="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-[11.5px] text-white/65 transition-colors hover:bg-white/[0.05] hover:text-white"
            role="menuitem"
            @click="close"
          >
            <svg
              class="h-3.5 w-3.5 text-white/40"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
              aria-hidden="true"
            >
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-width="1.75"
                d="M4 5.5A1.5 1.5 0 0 1 5.5 4h13A1.5 1.5 0 0 1 20 5.5v13a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 18.5v-13ZM8 4v16"
              />
            </svg>
            Your graphs
          </NuxtLink>

          <button
            v-if="isCloud"
            type="button"
            class="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-[11.5px] text-white/65 transition-colors hover:bg-white/[0.05] hover:text-white disabled:cursor-wait disabled:opacity-40"
            :disabled="cloudStatus === 'syncing'"
            role="menuitem"
            @click="handleSync"
          >
            <svg
              class="h-3.5 w-3.5 text-white/40"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
              aria-hidden="true"
            >
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-width="1.75"
                d="M20 11a8 8 0 1 0-2.3 5.7M20 5v6h-6"
              />
            </svg>
            {{ cloudStatus === 'syncing' ? 'Syncing…' : 'Sync now' }}
          </button>
        </div>

        <div class="border-t border-white/[0.06] p-1.5">
          <button
            type="button"
            class="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-[11.5px] text-red-400 transition-colors hover:bg-red-500/[0.08] disabled:opacity-40"
            :disabled="busy"
            role="menuitem"
            @click="handleSignOut"
          >
            <svg
              class="h-3.5 w-3.5 opacity-75"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
              aria-hidden="true"
            >
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-width="1.75"
                d="M15 17l5-5-5-5M20 12H9M12 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h6"
              />
            </svg>
            Sign out
          </button>
        </div>
      </div>
    </transition>
  </div>
</template>