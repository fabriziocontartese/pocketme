import { useRef, useState } from 'react'

// Drop into the Settings view: <DataControls sync={sync} />
// Export/import always work. Cloud sign-in appears only when Supabase is configured.
export default function DataControls({ sync }) {
  const fileInput = useRef(null)
  const [notice, setNotice] = useState('')

  async function guard(action, success) {
    setNotice('')
    try {
      await action()
      if (success) setNotice(success)
    } catch (err) {
      setNotice(err.message)
    }
  }

  const statusText = {
    'local-only': 'Saved on this device only. Export a backup to keep your archive safe.',
    'signed-out': 'Saved on this device. Sign in to also keep a durable cloud copy.',
    'link-sent': 'Check your email for a sign-in link.',
    syncing: 'Syncing your archive…',
    synced: sync.lastSyncedAt
      ? `Cloud copy up to date (${sync.lastSyncedAt.toLocaleTimeString()}).`
      : 'Cloud copy up to date.',
    error: `Sync problem: ${sync.error}. Your answers are still saved on this device.`,
  }[sync.status]

  return (
    <div className="privacy-card">
      <strong>Your archive, backed up.</strong>
      <p>{statusText}</p>
      <div className="composer-actions">
        {sync.configured && !sync.user ? (
          <button type="button" className="primary" onClick={() => guard(sync.requestMagicLink)}>
            Email me a sign-in link
          </button>
        ) : null}
        {sync.user ? (
          <button type="button" onClick={() => guard(sync.signOut)}>Sign out of cloud sync</button>
        ) : null}
        <button type="button" onClick={() => sync.exportNow()}>Export my archive (JSON)</button>
        <button type="button" onClick={() => fileInput.current?.click()}>Import archive</button>
        <input
          ref={fileInput}
          type="file"
          accept="application/json"
          hidden
          onChange={(event) => {
            const file = event.target.files?.[0]
            event.target.value = ''
            if (file) guard(() => sync.importFile(file), 'Archive imported and merged.')
          }}
        />
      </div>
      {notice ? <p className="form-note">{notice}</p> : null}
    </div>
  )
}
