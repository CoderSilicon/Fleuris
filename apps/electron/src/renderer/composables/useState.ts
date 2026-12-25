import { ref, type Ref } from 'vue'

const states = new Map<string, Ref<unknown>>()

export function useState<T>(key: string, init: () => T): Ref<T> {
  let state = states.get(key) as Ref<T> | undefined

  if (!state) {
    state = ref(init()) as Ref<T>
    states.set(key, state as Ref<unknown>)
  }

  return state
}
