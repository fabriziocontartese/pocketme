import { useCallback, useEffect, useRef, useState } from 'react'
import { supabase } from './supabaseClient.js'
import {
  isSupabaseConfigured,
  mergeStates,
  parseImportFile,
  exportArchive,
  pullArchive,
  pushArchive,
  sendMagicLink,
  signOut,
} from './archiveSync.js'

// Call once at the App root: const sync = useArchiveSync(state, setState)
// Pass `sync` down to Settings for the sign-in / export / import controls.
// When Supabase env vars are absent every cloud path is inert and the app
// behaves exactly as the localStorage-only version does today.
export function useArchiveSync(state, setState) {
  const [user, setUser] = useState(null)
  const [status, setStatus] = useState(isSupabaseConfigured ? 'signed-out' : 'local-only')
  const [lastSyncedAt, setLastSyncedAt] = useState(null)
  const [error, setError] = useState('')
  const pulledForRef = useRef(null)
  const stateRef = useRef(state)
  stateRef.current = state

  // Track the auth session (magic-link redirect lands here).
  useEffect(() => {
    if (!supabase) return
    supabase.auth.getSession().then(({ data }) => setUser(data.session?.user || null))
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user || null)
    })
    return () => listener.subscription.unsubscribe()
  }, [])

  // On sign-in: pull the durable copy, merge by message id, push the union back.
  useEffect(() => {
    if (!user || pulledForRef.current === user.id) return
    pulledForRef.current = user.id
    setStatus('syncing')
    pullArchive(user)
      .then(async (remote) => {
        const merged = mergeStates(stateRef.current, remote)
        setState((current) => ({ ...mergeStates(current, remote), activeView: current.activeView }))
        await pushArchive(user, merged)
        setLastSyncedAt(new Date())
        setStatus('synced')
      })
      .catch((err) => {
        setError(err.message)
        setStatus('error')
      })
  }, [user, setState])

  // Local-first: localStorage writes happen in App as before; this debounced
  // push mirrors every change to Supabase in the background.
  useEffect(() => {
    if (!user || pulledForRef.current !== user.id) return
    const timer = setTimeout(() => {
      pushArchive(user, stateRef.current)
        .then(() => {
          setLastSyncedAt(new Date())
          setStatus('synced')
          setError('')
        })
        .catch((err) => {
          setError(err.message)
          setStatus('error')
        })
    }, 1500)
    return () => clearTimeout(timer)
  }, [state, user])

  const requestMagicLink = useCallback(async () => {
    const { email, name } = stateRef.current.profile || {}
    if (!email) throw new Error('Add your email first.')
    await sendMagicLink(email, name)
    setStatus('link-sent')
  }, [])

  const importFile = useCallback(
    async (file) => {
      const imported = await parseImportFile(file)
      setState((current) => ({ ...mergeStates(current, imported), activeView: current.activeView }))
    },
    [setState],
  )

  return {
    configured: isSupabaseConfigured,
    user,
    status,
    error,
    lastSyncedAt,
    requestMagicLink,
    signOut: async () => {
      pulledForRef.current = null
      await signOut()
      setStatus('signed-out')
    },
    exportNow: () => exportArchive(stateRef.current),
    importFile,
  }
}
