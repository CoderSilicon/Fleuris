import PocketBase from 'pocketbase'
import { useRuntimeConfig } from './useRuntimeConfig'
import { useState } from './useState'

/**
 * Cloud auth kill-switch. While `false`, the cloud tab renders the
 * under-maintenance notice regardless of server health.
 */
export const CLOUD_AUTH_ENABLED = true

let client = null

/**
 * Returns the shared PocketBase browser client.
 *
 * The app is local-first: when `POCKETBASE_URL` is missing, the client is
 * `null` and every account-aware surface falls back to local mode.
 */
export function usePocketBase() {
  const config = useRuntimeConfig()

  const url = String(config.public.pocketbaseUrl || '').trim()
  const configured = Boolean(url)

  if (!configured) {
    return { pb: null, configured: false }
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
export function useCloudHealth() {
  const status = useState('fleuris:pb-health', () => 'unknown')
  const config = useRuntimeConfig()

  const url = String(config.public.pocketbaseUrl || '').trim()
  const configured = Boolean(url)

  async function check() {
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
