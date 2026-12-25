import {
  authErrorMessage,
  clearLocalProfile,
  loadLocalProfile,
  makeLocalUser,
  saveLocalProfile,
} from '~/utils/auth'
import type { LocalProfile, LocalUser } from '~/utils/auth'
import type PocketBase from 'pocketbase'
import { usePocketBase } from '~/composables/usePocketBase'

let initPromise: Promise<void> | null = null

/**
 * PocketBase user records don't match the shape the UI expects, so they are
 * normalised into the session shape the UI expects (`id`, `email`,
 * `user_metadata.full_name`, `app_metadata.provider`, `created_at`).
 */
function recordToUser(record: { id?: string; email?: string | null; name?: string; created?: string | null } | null): LocalUser | null {
  if (!record) return null

  return {
    id: record.id ?? '',
    email: record.email ?? null,
    user_metadata: {
      full_name: record.name ?? '',
      provider: 'pocketbase',
    },
    app_metadata: {
      provider: 'pocketbase',
    },
    created_at: record.created ?? null,
  }
}

/**
 * PocketBase reports field-level validation failures inside `error.data`;
 * surface the first readable message instead of the generic wrapper text.
 */
function pbErrorMessage(error: { data?: unknown; message?: string } | null | undefined): string {
  const data = error?.data
  if (data && typeof data === 'object') {
    for (const value of Object.values(data)) {
      const messages = Array.isArray(value) ? value : [value]
      for (const entry of messages) {
        if (entry && typeof entry === 'object' && 'message' in entry && typeof (entry as { message?: unknown }).message === 'string') {
          return (entry as { message: string }).message
        }
        if (typeof entry === 'string') return entry
      }
    }
  }

  return error?.message || ''
}

export interface UseAuthReturn {
  user: { value: LocalUser | null }
  ready: { value: boolean }
  busy: { value: boolean }
  isConfigured: { value: boolean }
  isAuthenticated: { value: boolean }
  isLocal: { value: boolean }
  isCloud: { value: boolean }
  init: () => Promise<void>
  signInLocal: ({ name }: { name: string }) => Promise<LocalProfile>
  signUp: ({ email, password, fullName }: { email: string; password: string; fullName?: string }) => Promise<{ needsConfirmation: boolean; user: LocalUser }>
  signIn: ({ email, password }: { email: string; password: string }) => Promise<{ id: string }>
  signOut: () => Promise<void>
}

export function useAuth(): UseAuthReturn {
  const user = useState<LocalUser | null>('fleuris:auth-user', () => null)
  const ready = useState('fleuris:auth-ready', () => false)
  const busy = useState('fleuris:auth-busy', () => false)

  const { pb, configured } = usePocketBase()

  const isConfigured = computed(() => configured)
  const isAuthenticated = computed(() => Boolean(user.value?.id))
  const isLocal = computed(() => user.value?.app_metadata?.provider === 'local')
  const isCloud = computed(() => isAuthenticated.value && !isLocal.value)

  function applySession(record: { id?: string; email?: string | null; name?: string; created?: string | null } | null): void {
    user.value = recordToUser(record)
  }

  function applyLocalProfile(profile: LocalProfile): void {
    user.value = makeLocalUser(profile)
  }

  function clearAuth(): void {
    user.value = null
  }

  function requireClient(): PocketBase {
    if (!configured || !pb) {
      throw new Error('Cloud accounts aren’t available. Choose Local to continue.')
    }

    return pb
  }

  async function init(): Promise<void> {
    if (ready.value) return

    if (!import.meta.client) {
      ready.value = true
      return
    }

    if (initPromise) return initPromise

    initPromise = (async () => {
      try {
        // A local account is a complete auth session, not a temporary bypass.
        const profile = loadLocalProfile()
        if (profile) applyLocalProfile(profile)

        if (pb) {
          pb.authStore.onChange((token, model) => {
            if (model) {
              clearLocalProfile()
              applySession(model)
            } else {
              clearAuth()
            }

            ready.value = true
          })

          // The stored token may be expired while its refresh token is still
          // valid — renew it once before deciding there is no session.
          if (pb.authStore.token && !pb.authStore.isValid) {
            try {
              await pb.collection('users').authRefresh()
            } catch {
              pb.authStore.clear()
            }
          }

          if (pb.authStore.isValid && pb.authStore.model) {
            clearLocalProfile()
            applySession(pb.authStore.model)
          }
        }
      } catch {
        // Keep any local account that was restored; auth errors are surfaced in the UI.
      } finally {
        ready.value = true
      }
    })()

    return initPromise
  }

  async function signInLocal({ name }: { name: string }): Promise<LocalProfile> {
    const cleanName = String(name || '').trim()
    if (!cleanName) throw new Error('Enter a name to finish setting up your local account.')
    if (cleanName.length > 60) throw new Error('Keep your name under 60 characters.')

    busy.value = true
    try {
      const profile: LocalProfile = {
        id: globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2)}`,
        name: cleanName,
        createdAt: new Date().toISOString(),
      }

      saveLocalProfile(profile)
      applyLocalProfile(profile)
      return profile
    } finally {
      busy.value = false
    }
  }

  async function signUp({
    email,
    password,
    fullName = '',
  }: {
    email: string
    password: string
    fullName?: string
  }): Promise<{ needsConfirmation: boolean; user: LocalUser }> {
    const client = requireClient()
    const cleanEmail = String(email).trim()

    busy.value = true
    try {
      let record: { id?: string; name?: string }
      try {
        record = await client.collection('users').create({
          email: cleanEmail,
          password,
          passwordConfirm: password,
          name: String(fullName || '').trim(),
        })
      } catch (issue) {
        throw new Error(authErrorMessage(pbErrorMessage(issue)))
      }

      try {
        const auth = await client.collection('users').authWithPassword(cleanEmail, password)
        clearLocalProfile()
        applySession(auth.record)
        return { needsConfirmation: false, user: recordToUser(auth.record) }
      } catch {
        // The account exists but PocketBase requires email verification first.
        return { needsConfirmation: true, user: recordToUser(record) }
      }
    } finally {
      busy.value = false
    }
  }

  async function signIn({ email, password }: { email: string; password: string }): Promise<{ id: string }> {
    const client = requireClient()

    busy.value = true
    try {
      const auth = await client.collection('users').authWithPassword(
        String(email).trim(),
        password,
      )

      clearLocalProfile()
      applySession(auth.record)
      return { id: auth.record.id }
    } catch (issue) {
      throw new Error(authErrorMessage(pbErrorMessage(issue)))
    } finally {
      busy.value = false
    }
  }

  async function signOut(): Promise<void> {
    busy.value = true

    try {
      // Local sign-out always clears this browser's session, even offline.
      if (pb) pb.authStore.clear()
    } finally {
      clearLocalProfile()
      clearAuth()
      busy.value = false
    }
  }

  return {
    user,
    busy,
    isConfigured,
    isAuthenticated,
    isLocal,
    isCloud,
    init,
    signInLocal,
    signUp,
    signIn,
    signOut,
  }
}
