import { useLiveQuery } from 'dexie-react-hooks'
import { useEffect, useState } from 'react'
import { db } from '../db/client'
import { countPending, pushChanges, restoreLedger } from '../db/sync'
import { api, ApiError } from '../lib/api'
import { loadSession, saveSession } from '../lib/session'

const RETRY_DELAY = 30_000

type SyncState = 'working' | 'done' | 'failed' | 'signedOut'

let running = false
let queued = false

/** Runs one sync at a time. A request made during a sync starts another one after it. */
async function sync(onChange: (state: SyncState) => void): Promise<void> {
  if (running) {
    queued = true
    return
  }
  running = true
  onChange('working')
  try {
    do {
      queued = false
      const session = loadSession()
      if (!session) return
      if (!session.restored) {
        await restoreLedger(db, api)
        saveSession({ ...session, restored: true })
      }
      await pushChanges(db, api)
    } while (queued)
    onChange('done')
  } catch (error) {
    onChange(error instanceof ApiError && error.status === 401 ? 'signedOut' : 'failed')
  } finally {
    running = false
  }
}

export function useSync() {
  const pending = useLiveQuery(() => countPending(db), [])
  const [state, setState] = useState<SyncState>('working')

  useEffect(() => {
    if (pending !== undefined) void sync(setState)
  }, [pending])

  useEffect(() => {
    const onWake = () => {
      if (document.visibilityState === 'visible') void sync(setState)
    }
    window.addEventListener('online', onWake)
    document.addEventListener('visibilitychange', onWake)
    return () => {
      window.removeEventListener('online', onWake)
      document.removeEventListener('visibilitychange', onWake)
    }
  }, [])

  useEffect(() => {
    if (state !== 'failed') return
    const timer = setTimeout(() => void sync(setState), RETRY_DELAY)
    return () => clearTimeout(timer)
  }, [state])

  return { pending: pending ?? 0, state }
}
