import { useState } from 'react'
import { useAuth } from '@/features/auth/useAuth'
import { Button } from '@/shared/components'
import { getFirebaseClient } from '@/shared/firebase/config'
import { exportAndDownload } from './exportData'

export function ExportButton() {
  const { member } = useAuth()
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState<string | null>(null)

  if (!member || member.role !== 'admin') {
    return null
  }

  return (
    <div>
      <Button
        type="button"
        variant="secondary"
        disabled={busy}
        onClick={() => {
          void (async () => {
            setBusy(true)
            setMessage(null)
            try {
              if (!window.confirm('Download a JSON backup of members and events?')) {
                return
              }
              const { db } = getFirebaseClient()
              const filename = await exportAndDownload(db)
              setMessage(`Downloaded ${filename}`)
            } catch (error) {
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
        {busy ? 'Exporting…' : 'Export data'}
      </Button>
      {message ? (
        <p role="status" style={{ margin: '0.5rem 0 0', fontSize: '0.875rem' }}>
          {message}
        </p>
      ) : null}
    </div>
  )
}
