import type { ReactNode, SelectHTMLAttributes } from 'react'
import { useId } from 'react'
import styles from './Select.module.css'

export type SelectOption = {
  value: string
  label: string
  disabled?: boolean
}

export type SelectProps = {
  label: string
  options: SelectOption[]
  hint?: string | undefined
  error?: string | undefined
  placeholder?: string | undefined
  required?: boolean | undefined
} & Omit<SelectHTMLAttributes<HTMLSelectElement>, 'id' | 'children'>

export function Select({
  label,
  options,
  hint,
  error,
  placeholder,
  required,
  name,
  className,
  ...rest
}: SelectProps) {
  const generatedId = useId()
  const controlId = name ? `${name}-${generatedId}` : generatedId
  const errorId = `${controlId}-error`
  const hintId = `${controlId}-hint`
  const describedBy = [error ? errorId : null, hint ? hintId : null].filter(Boolean).join(' ')

  return (
    <div className={styles.field}>
      <label className={styles.label} htmlFor={controlId}>
        {label}
        {required ? (
          <span className={styles.required} aria-hidden="true">
            *
          </span>
        ) : null}
      </label>
      <select
        id={controlId}
        name={name}
        className={[styles.select, error ? styles.selectInvalid : undefined, className]
          .filter(Boolean)
          .join(' ')}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy || undefined}
        required={required}
        {...rest}
      >
        {placeholder ? (
          <option value="" disabled>
            {placeholder}
          </option>
        ) : null}
        {options.map((option) => (
          <option key={option.value} value={option.value} disabled={option.disabled}>
            {option.label}
          </option>
        ))}
      </select>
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

export type SelectChildrenProps = {
  children: ReactNode
} & Omit<SelectProps, 'options'>
