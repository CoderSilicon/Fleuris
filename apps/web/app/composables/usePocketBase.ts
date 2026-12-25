import PocketBase from 'pocketbase'
import { useRuntimeConfig } from '#imports'

/**
 * Cloud auth kill-switch. While `false`, /login and /signup always render the
 * under-maintenance page regardless of server health. Flip to `true` to
 * re-enable cloud sign-in and sign-up.
 */
export const CLOUD_AUTH_ENABLED = false

let client: PocketBase | null = null

/**
 * Returns the shared PocketBase browser client.
 *
 * The app is local-first: when `POCKETBASE_URL` is missing, the client is
 * `null` and every account-aware surface falls back to local mode.
 */
export interface PocketBaseClient {
  pb: PocketBase | null
  configured: boolean
}

export function usePocketBase(): PocketBaseClient {
  const config = useRuntimeConfig()

  const url = String(config.public.pocketbaseUrl || '').trim()
  const configured = Boolean(url)

  if (!configured) {
    return { pb: null, configured: false }
  }

  // The client is browser-only, but `configured` must match on the server so
  // the auth pages render the same form during SSR and hydration.
  if (!import.meta.client) {
    return { pb: null, configured: true }
  }

  if (!client) {
    client = new PocketBase(url)
    client.autoCancellation(false)
  }

  return { pb: client, configured: true }
}

/**
 * Cloud availability probe. Auth pages use this to swap the sign-in form for
 * an under-maintenance notice when the PocketBase server can't be reached.
 * Status is shared across pages via useState: 'unknown' | 'up' | 'down'.
 */
export interface CloudHealth {
  status: { value: 'unknown' | 'up' | 'down' }
  check: () => Promise<'unknown' | 'up' | 'down'>
  configured: boolean
}

export function useCloudHealth(): CloudHealth {
  const status = useState('fleuris:pb-health', () => 'unknown')
  const config = useRuntimeConfig()

  const url = String(config.public.pocketbaseUrl || '').trim()
  const configured = Boolean(url)

  async function check(): Promise<'unknown' | 'up' | 'down'> {
    if (!configured) {
      status.value = 'down'
      return status.value
    }

    try {
      const response = await fetch(`${url}/api/health`, {
        signal: AbortSignal.timeout(4000),
      })
      status.value = response.ok ? 'up' : 'down'
    } catch {
      status.value = 'down'
    }

    return status.value
  }

  return { status, check, configured }
}
