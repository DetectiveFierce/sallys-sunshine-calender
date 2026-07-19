import { getFamilyRoster } from '@/config/familyRoster'
import { classNames } from '@/shared/styles/classNames'
import styles from './AttendeePicker.module.css'

export type AttendeePickerProps = {
  value: string[]
  onChange: (names: string[]) => void
  /** Fieldset legend / role title (default: People). */
  legend?: string
  /** Optional helper text under the legend. Pass null to hide. */
  hint?: string | null
  error?: string | undefined
  disabled?: boolean
}

const DEFAULT_HINT =
  'Select who is going. This is also who the family sees as involved if a substitute is needed.'

/**
 * Multi-select list of family people involved in an event
 * (attendance and day-to-day responsibility in one place).
 */
export function AttendeePicker({
  value,
  onChange,
  legend = 'People',
  hint = DEFAULT_HINT,
  error,
  disabled = false,
}: AttendeePickerProps) {
  const roster = getFamilyRoster()
  const selected = new Set(value)

  function toggle(name: string) {
    if (disabled) {
      return
    }
    const next = new Set(selected)
    if (next.has(name)) {
      next.delete(name)
    } else {
      next.add(name)
    }
    // Preserve roster order
    onChange(roster.filter((person) => next.has(person)))
  }

  function selectAll() {
    if (!disabled) {
      onChange([...roster])
    }
  }

  function clearAll() {
    if (!disabled) {
      onChange([])
    }
  }

  return (
    <fieldset className={styles.fieldset} disabled={disabled}>
      <legend className={styles.legend}>{legend}</legend>
      {hint ? <p className={styles.hint}>{hint}</p> : null}

      <div className={styles.toolbar}>
        <button type="button" className={styles.toolButton} onClick={selectAll}>
          Select all
        </button>
        <button type="button" className={styles.toolButton} onClick={clearAll}>
          Clear
        </button>
        <span className={styles.count}>
          {value.length} selected
        </span>
      </div>

      <div className={styles.grid} role="group" aria-label={legend}>
        {roster.map((name) => {
          const isOn = selected.has(name)
          return (
            <label
              key={name}
              className={classNames(styles.chip, isOn && styles.chipSelected)}
            >
              <input
                type="checkbox"
                className={styles.checkbox}
                checked={isOn}
                onChange={() => toggle(name)}
              />
              <span>{name}</span>
            </label>
          )
        })}
      </div>

      {error ? (
        <p className={styles.error} role="alert">
          {error}
        </p>
      ) : null}
    </fieldset>
  )
}
