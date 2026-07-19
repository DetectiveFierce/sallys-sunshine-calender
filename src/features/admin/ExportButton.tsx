import { useState } from 'react'
import { useAuth } from '@/features/auth/useAuth'
import { Button } from '@/shared/components'
import { getFirebaseClient } from '@/shared/firebase/config'
import { exportAndDownload } from './exportData'
import styles from './ExportButton.module.css'

export function ExportButton() {
  const { member } = useAuth()
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState<string | null>(null)
  const [failed, setFailed] = useState(false)

  if (!member || member.role !== 'admin') {
    return null
  }

  return (
    <div className={styles.root}>
      <Button
        type="button"
        variant="secondary"
        disabled={busy}
        aria-label={busy ? 'Exporting calendar data' : 'Export calendar data'}
        onClick={() => {
          void (async () => {
            setBusy(true)
            setMessage(null)
            setFailed(false)
            try {
              if (!window.confirm('Download a JSON backup of members and events?')) {
                return
              }
              const { db } = getFirebaseClient()
              const filename = await exportAndDownload(db)
              setMessage(`Downloaded ${filename}`)
            } catch (error) {
              setFailed(true)
              setMessage(
                error instanceof Error
                  ? error.message
                  : 'Export failed. Please try again.',
              )
            } finally {
              setBusy(false)
            }
          })()
        }}
      >
        {/* Short label keeps the sticky header usable on narrow phones. */}
        {busy ? 'Exporting…' : 'Export'}
      </Button>
      {message ? (
        <p className={failed ? styles.error : styles.status} role="status">
          {message}
        </p>
      ) : null}
    </div>
  )
}
