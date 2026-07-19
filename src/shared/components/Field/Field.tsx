import type { InputHTMLAttributes, ReactNode, TextareaHTMLAttributes } from 'react'
import { useId } from 'react'
import styles from './Field.module.css'

type SharedFieldProps = {
  label: string
  hint?: string | undefined
  error?: string | undefined
  required?: boolean | undefined
}

export type TextFieldProps = SharedFieldProps &
  Omit<InputHTMLAttributes<HTMLInputElement>, 'id'> & {
    as?: 'input'
  }

export type TextAreaFieldProps = SharedFieldProps &
  Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, 'id'> & {
    as: 'textarea'
  }

export type FieldProps = TextFieldProps | TextAreaFieldProps

export function Field(props: FieldProps) {
  const generatedId = useId()
  const controlId = props.name ? `${props.name}-${generatedId}` : generatedId
  const errorId = `${controlId}-error`
  const hintId = `${controlId}-hint`
  const describedBy = [props.error ? errorId : null, props.hint ? hintId : null]
    .filter(Boolean)
    .join(' ')

  const label = (
    <label className={styles.label} htmlFor={controlId}>
      {props.label}
      {props.required ? (
        <span className={styles.required} aria-hidden="true">
          *
        </span>
      ) : null}
    </label>
  )

  const footer = (
    <>
      {props.hint ? (
        <p id={hintId} className={styles.hint}>
          {props.hint}
        </p>
      ) : null}
      {props.error ? (
        <p id={errorId} className={styles.error} role="alert">
          {props.error}
        </p>
      ) : null}
    </>
  )

  if (props.as === 'textarea') {
    const { label: _label, hint: _hint, error, required, as: _as, className, ...rest } = props
    return (
      <div className={styles.field}>
        {label}
        <textarea
          id={controlId}
          className={[styles.control, error ? styles.controlInvalid : undefined, className]
            .filter(Boolean)
            .join(' ')}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy || undefined}
          {...rest}
          required={Boolean(required)}
        />
        {footer}
      </div>
    )
  }

  const { label: _label, hint: _hint, error, required, as: _as, className, ...rest } = props
  return (
    <div className={styles.field}>
      {label}
      <input
        id={controlId}
        className={[styles.control, error ? styles.controlInvalid : undefined, className]
          .filter(Boolean)
          .join(' ')}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy || undefined}
        {...rest}
        required={Boolean(required)}
      />
      {footer}
    </div>
  )
}

export type FieldShellProps = {
  children: ReactNode
  label: string
  htmlFor: string
  hint?: string
  error?: string
  required?: boolean
}

/** Labeled wrapper for custom controls (e.g. React Hook Form controllers). */
export function FieldShell({
  children,
  label,
  htmlFor,
  hint,
  error,
  required,
}: FieldShellProps) {
  const errorId = `${htmlFor}-error`
  const hintId = `${htmlFor}-hint`

  return (
    <div className={styles.field}>
      <label className={styles.label} htmlFor={htmlFor}>
        {label}
        {required ? (
          <span className={styles.required} aria-hidden="true">
            *
          </span>
        ) : null}
      </label>
      {children}
      {hint ? (
        <p id={hintId} className={styles.hint}>
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={errorId} className={styles.error} role="alert">
          {error}
        </p>
      ) : null}
    </div>
  )
}
