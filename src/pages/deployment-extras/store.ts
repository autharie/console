import { useSyncExternalStore } from 'react'
import { useParams } from '@tanstack/react-router'
import { FEATURED_DEPLOYMENT_ID } from '@/data/ids'

export interface Store<T> {
  get: () => T
  update: (change: (current: T) => T) => void
  subscribe: (listener: () => void) => () => void
}

function createStore<T>(initial: T): Store<T> {
  let value = initial
  const listeners = new Set<() => void>()

  return {
    get: () => value,
    update: (change) => {
      value = change(value)
      listeners.forEach((listener) => listener())
    },
    subscribe: (listener) => {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
  }
}

/**
 * State that outlives the screen showing it, one store per key.
 *
 * The screens of a section share what the user did on them: a webhook
 * created on the form has to be in the list the form sends them back to.
 * It lives in memory, so a reload starts from the fixtures again.
 */
export function keyedStore<T>(initialFor: (key: string) => T): (key: string) => Store<T> {
  const stores = new Map<string, Store<T>>()

  return (key) => {
    let store = stores.get(key)
    if (!store) {
      store = createStore(initialFor(key))
      stores.set(key, store)
    }
    return store
  }
}

export function useStore<T>(store: Store<T>): T {
  return useSyncExternalStore(store.subscribe, store.get, store.get)
}

export function useDeploymentId(): string {
  const { deploymentId } = useParams({ strict: false }) as { deploymentId?: string }
  return deploymentId ?? FEATURED_DEPLOYMENT_ID
}
