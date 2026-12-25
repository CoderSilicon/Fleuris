import { isRef, watchEffect } from 'vue'

type HeadInput =
  | { title?: unknown }
  | (() => { title?: unknown })

export function useHead(input: HeadInput) {
  watchEffect(() => {
    const value = typeof input === 'function' ? input() : input
    const title = value?.title
    const resolved = isRef(title) ? title.value : typeof title === 'function' ? title() : title

    if (typeof resolved === 'string' && resolved.trim()) {
      document.title = resolved
    }
  })
}
