import { useSyncExternalStore } from 'react'
import { readWorkspace, storageKey } from './model.js'

let storage
try {
  storage = window.localStorage
} catch {
  // Private browser policies can disable persistence.
}

let snapshot = readWorkspace(storage)
let failure = !storage
const listeners = new Set()

function notify() {
  for (const listener of listeners) listener()
}

function subscribe(listener) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

window.addEventListener('storage', (event) => {
  if (!failure && event.storageArea === storage && (event.key === storageKey || event.key === null)) {
    snapshot = readWorkspace(storage)
    notify()
  }
})

export function updateWorkspace(update) {
  const current = failure ? snapshot : readWorkspace(storage)
  const next = update(current)
  if (next === current) return
  try {
    storage.setItem(storageKey, JSON.stringify(next))
    failure = false
  } catch {
    failure = true
  }
  snapshot = next
  notify()
}

export function useWorkspace() {
  return useSyncExternalStore(subscribe, () => snapshot)
}

export function useStorageFailure() {
  return useSyncExternalStore(subscribe, () => failure)
}
