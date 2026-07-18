import { Button } from '@/shared/components'
import { useAuth } from './useAuth'
import styles from './AccessDeniedPage.module.css'

export type AccessDeniedReason = 'missing_member' | 'inactive' | 'error'

export type AccessDeniedPageProps = {
  reason: AccessDeniedReason
  details?: string | null
}

export function AccessDeniedPage({ reason, details }: AccessDeniedPageProps) {
  const { signOut, user } = useAuth()

  const copy = getCopy(reason, user?.email ?? null, details)

  return (
    <div className={styles.page}>
      <section className={styles.card} aria-labelledby="access-denied-title">
        <h1 id="access-denied-title" className={styles.title}>
          {copy.title}
        </h1>
        <p className={styles.message}>{copy.message}</p>
        <div className={styles.actions}>
          <Button type="button" variant="secondary" onClick={() => void signOut()}>
            Sign out
          </Button>
        </div>
      </section>
    </div>
  )
}

function getCopy(
  reason: AccessDeniedReason,
  email: string | null,
  details?: string | null,
): { title: string; message: string } {
  if (reason === 'inactive') {
    return {
      title: 'Account not active',
      message: email
        ? `The family profile for ${email} is inactive. Please contact a family administrator if you need access restored.`
        : 'Your family profile is inactive. Please contact a family administrator if you need access restored.',
    }
  }

  if (reason === 'error') {
    return {
      title: 'Could not verify access',
      message:
        details ??
        'We could not load your family profile. Check your connection and try signing in again.',
    }
  }

  return {
    title: 'No family profile found',
    message: email
      ? `You are signed in as ${email}, but this account is not on the family member list. Ask an administrator to add your profile.`
      : 'This account is not on the family member list. Ask an administrator to add your profile.',
  }
}
