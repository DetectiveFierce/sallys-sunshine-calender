import { APP_TIMEZONE, DAYTIME_ZONES } from '@/config/calendar'
import styles from './App.module.css'

export function App() {
  return (
    <div className={styles.shell}>
      <header className={styles.header}>
        <div className={styles.brand}>
          <h1 className={styles.title}>Sally&apos;s Sunshine Calendar</h1>
          <p className={styles.tagline}>A private family calendar</p>
        </div>
      </header>
      <main className={styles.main}>
        <section className={styles.card} aria-labelledby="setup-heading">
          <h2 id="setup-heading">Project setup</h2>
          <p>
            Phase 0 tooling is in place. Authentication, calendar views, and events will land in
            later phases.
          </p>
          <p>
            Application timezone: <strong>{APP_TIMEZONE}</strong>
          </p>
          <ul>
            {DAYTIME_ZONES.map((zone) => (
              <li key={zone.id}>
                {zone.label}: {zone.startHour}:00–{zone.endHour}:00
              </li>
            ))}
          </ul>
          <p className={styles.meta}>Invite-only · Shared household calendar · Mobile-first day view</p>
        </section>
      </main>
    </div>
  )
}

export default App
