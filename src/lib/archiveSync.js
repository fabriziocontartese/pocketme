import { supabase, isSupabaseConfigured } from './supabaseClient.js'

// Local-first archive sync.
//
// The whole app state (profile, threads, chat) is one versioned object, so it
// syncs as one JSON document per user in public.pocketme_archives, guarded by
// row-level security (owner only). localStorage stays the immediate write
// path; Supabase is the durable copy that survives cache clears and device
// switches. Merging is by message id, newest updatedAt wins, so two devices
// answering different questions never overwrite each other.

export { isSupabaseConfigured }

const TABLE = 'pocketme_archives'

function stamp(message) {
  return message.updatedAt || message.createdAt || ''
}

function mergeMessages(a = [], b = []) {
  const byId = new Map()
  for (const message of [...a, ...b]) {
    if (!message?.id) continue
    const existing = byId.get(message.id)
    if (!existing || stamp(message) >= stamp(existing)) byId.set(message.id, message)
  }
  return [...byId.values()].sort((x, y) => stamp(x).localeCompare(stamp(y)))
}

function mergeProfile(local = {}, remote = {}, localNewer) {
  const [primary, secondary] = localNewer ? [local, remote] : [remote, local]
  const merged = { ...secondary }
  for (const [key, value] of Object.entries(primary)) {
    if (value !== '' && value != null) merged[key] = value
  }
  return merged
}

export function mergeStates(local, remote) {
  if (!remote) return local
  if (!local) return remote
  const localNewer = (local.updatedAt || '') >= (remote.updatedAt || '')
  const threadIds = new Set([
    ...Object.keys(local.threads || {}),
    ...Object.keys(remote.threads || {}),
  ])
  const threads = {}
  for (const id of threadIds) {
    threads[id] = mergeMessages(local.threads?.[id], remote.threads?.[id])
  }
  return {
    ...local,
    version: Math.max(local.version || 0, remote.version || 0),
    profile: mergeProfile(local.profile, remote.profile, localNewer),
    currentStep: localNewer ? local.currentStep : remote.currentStep,
    threads,
    chatMessages: mergeMessages(local.chatMessages, remote.chatMessages),
    updatedAt: localNewer ? local.updatedAt : remote.updatedAt,
  }
}

// Strip transient UI state before it leaves the device.
export function serializableState(state) {
  const { activeView, ...rest } = state
  return { ...rest, updatedAt: state.updatedAt || new Date().toISOString() }
}

export async function sendMagicLink(email, name) {
  if (!supabase) throw new Error('Cloud sync is not configured yet.')
  const { error } = await supabase.auth.signInWithOtp({
    email: email.trim(),
    options: {
      emailRedirectTo: window.location.origin,
      data: name ? { display_name: name.trim() } : undefined,
    },
  })
  if (error) throw error
}

export async function signOut() {
  if (supabase) await supabase.auth.signOut()
}

async function ensureProfile(user, displayName) {
  // profiles.id references auth.users; RLS lets a user manage only their row.
  await supabase.from('profiles').upsert(
    { id: user.id, display_name: displayName || user.email || 'PocketMe owner' },
    { onConflict: 'id', ignoreDuplicates: true },
  )
}

export async function pullArchive(user) {
  if (!supabase || !user) return null
  const { data, error } = await supabase
    .from(TABLE)
    .select('state, updated_at')
    .eq('owner_id', user.id)
    .maybeSingle()
  if (error) throw error
  return data?.state || null
}

export async function pushArchive(user, state) {
  if (!supabase || !user) return
  await ensureProfile(user, state.profile?.name)
  const { error } = await supabase.from(TABLE).upsert(
    {
      owner_id: user.id,
      state: serializableState(state),
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'owner_id' },
  )
  if (error) throw error
}

// --- Portability: works with or without Supabase configured ---

export function exportArchive(state) {
  const payload = {
    format: 'pocketme-archive',
    formatVersion: 1,
    exportedAt: new Date().toISOString(),
    state: serializableState(state),
  }
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `pocketme-archive-${new Date().toISOString().slice(0, 10)}.json`
  link.click()
  URL.revokeObjectURL(url)
}

export async function parseImportFile(file) {
  const parsed = JSON.parse(await file.text())
  const state = parsed?.format === 'pocketme-archive' ? parsed.state : parsed
  if (!state || typeof state !== 'object' || typeof state.threads !== 'object') {
    throw new Error('That file does not look like a PocketMe archive export.')
  }
  return state
}
