import { useState } from 'react'
import { DAYTIME_ZONES } from '@/config/calendar'
import { PageHeader } from '@/app/layout/PageHeader'
import { Button, Dialog, EmptyState, Sheet } from '@/shared/components'
import { classNames } from '@/shared/styles/classNames'
import styles from './CalendarHomePage.module.css'

const zoneClassName: Record<string, string> = {
  morning: styles.zoneMorning ?? '',
  midday: styles.zoneMidday ?? '',
  afternoon: styles.zoneAfternoon ?? '',
}

/**
 * Temporary calendar landing page for the application shell.
 * Real week/day views arrive in Phase 4.
 */
export function CalendarHomePage() {
  const [dialogOpen, setDialogOpen] = useState(false)
  const [sheetOpen, setSheetOpen] = useState(false)

  return (
    <div className={styles.panel}>
      <PageHeader
        title="Shared calendar"
        description="One household schedule for visits, outings, appointments, and Sunday dinner. Week view on desktop and day view on phones will live here."
        actions={
          <Button type="button" onClick={() => setSheetOpen(true)}>
            Add event
          </Button>
        }
      />

      <ul className={styles.zoneList} aria-label="Daytime scheduling zones">
        {DAYTIME_ZONES.map((zone) => (
          <li
            key={zone.id}
            className={classNames(styles.zoneCard, zoneClassName[zone.id])}
          >
            <h2>{zone.label}</h2>
            <p>
              {formatHour(zone.startHour)} – {formatHour(zone.endHour)} · visual guide only
            </p>
          </li>
        ))}
      </ul>

      <EmptyState
        title="No events yet"
        message="Events will appear on the timeline once authentication and the calendar views are connected. You can still explore shared controls below."
        actions={
          <>
            <Button type="button" variant="secondary" onClick={() => setDialogOpen(true)}>
              Open sample dialog
            </Button>
            <Button type="button" onClick={() => setSheetOpen(true)}>
              Open sample sheet
            </Button>
          </>
        }
      />

      <section className={styles.preview} aria-labelledby="shell-preview-heading">
        <h2 id="shell-preview-heading">Shell ready</h2>
        <p>
          Responsive navigation, visible keyboard focus, and shared form controls are in place for
          the next phases.
        </p>
        <div className={styles.previewActions}>
          <Button type="button" variant="ghost" onClick={() => setDialogOpen(true)}>
            About this build
          </Button>
        </div>
      </section>

      <Dialog
        open={dialogOpen}
        title="About this shell"
        onClose={() => setDialogOpen(false)}
        footer={
          <Button type="button" variant="secondary" onClick={() => setDialogOpen(false)}>
            Close
          </Button>
        }
      >
        <p>
          Phase 1 delivers the design foundation and application chrome. Sign-in, events, and the
          real calendar grid come next.
        </p>
      </Dialog>

      <Sheet
        open={sheetOpen}
        title="Add event"
        onClose={() => setSheetOpen(false)}
        footer={
          <>
            <Button type="button" variant="secondary" onClick={() => setSheetOpen(false)}>
              Cancel
            </Button>
            <Button type="button" disabled>
              Save event
            </Button>
          </>
        }
      >
        <p>
          Event creation lands in Phase 5. This sheet previews the spacious mobile-friendly layout
          family members will use on phones.
        </p>
      </Sheet>
    </div>
  )
}

function formatHour(hour: number): string {
  const period = hour >= 12 ? 'p.m.' : 'a.m.'
  const twelveHour = hour % 12 === 0 ? 12 : hour % 12
  return `${twelveHour}:00 ${period}`
}
