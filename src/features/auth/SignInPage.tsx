import { useState, type FormEvent } from 'react'
import { Button, Field } from '@/shared/components'
import { useAuth } from './useAuth'
import styles from './SignInPage.module.css'

export function SignInPage() {
  const { signIn, errorMessage, clearError } = useAuth()
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    clearError()
    setSubmitting(true)

    try {
      await signIn(username, password)
    } catch {
      // Error message is stored in auth context for display.
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className={styles.page}>
      <section className={styles.card} aria-labelledby="sign-in-title">
        <div className={styles.brand}>
          <span className={styles.mark} aria-hidden="true">
            SS
          </span>
          <h1 id="sign-in-title" className={styles.title}>
            Sally&apos;s Sunshine Calendar
          </h1>
        </div>

        <p className={styles.intro}>
          Sign in with the shared family username and password. There is no public registration.
        </p>

        <form className={styles.form} onSubmit={handleSubmit} noValidate>
          <Field
            label="Username"
            name="username"
            type="text"
            autoComplete="username"
            value={username}
            required
            onChange={(event) => setUsername(event.target.value)}
          />
          <Field
            label="Password"
            name="password"
            type="password"
            autoComplete="current-password"
            value={password}
            required
            onChange={(event) => setPassword(event.target.value)}
          />

          {errorMessage ? (
            <p className={styles.error} role="alert">
              {errorMessage}
            </p>
          ) : null}

          <Button type="submit" fullWidth disabled={submitting}>
            {submitting ? 'Signing in…' : 'Sign in'}
          </Button>
        </form>

        <p className={styles.note}>
          This calendar uses one shared family account. Ask whoever set up the app if you need the
          password.
        </p>
      </section>
    </div>
  )
}
