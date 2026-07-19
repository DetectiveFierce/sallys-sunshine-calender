import { useEffect, useMemo } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Button, Field, Select } from '@/shared/components'
import { formatInAppZone, getZonedParts, zonedDateTimeToUtc } from '@/shared/dates'
import { AttendeePicker } from './AttendeePicker'
import {
  DEFAULT_VISIT_LOCATION,
  EVENT_TYPES,
  EVENT_TYPE_LABELS,
  resolveEventTitle,
} from './event'
import { eventFormSchema, type EventFormValues } from './eventSchema'
import {
  samePersonOverlapWarning,
  type OverlapCandidate,
} from './overlapWarning'
import styles from './EventForm.module.css'

export type EventFormProps = {
  defaultValues: EventFormValues
  submitLabel: string
  onSubmit: (values: EventFormValues) => Promise<void>
  onCancel: () => void
  overlapCandidates?: OverlapCandidate[]
  excludeEventId?: string | undefined
  /** Notifies the parent when the form has unsaved edits (for sheet close confirmation). */
  onDirtyChange?: ((dirty: boolean) => void) | undefined
}

export function EventForm({
  defaultValues,
  submitLabel,
  onSubmit,
  onCancel,
  overlapCandidates = [],
  excludeEventId,
  onDirtyChange,
}: EventFormProps) {
  const {
    control,
    register,
    handleSubmit,
    watch,
    setValue,
    getValues,
    formState: { errors, isSubmitting, isDirty },
  } = useForm<EventFormValues>({
    resolver: zodResolver(eventFormSchema),
    defaultValues,
  })

  const type = watch('type')
  const startAt = watch('startAt')
  const endAt = watch('endAt')
  const assignedMemberId = watch('assignedMemberId')
  const attendeeNames = watch('attendeeNames')
  const cookingNames = watch('cookingNames')
  const cleaningNames = watch('cleaningNames')
  const isSundayDinner = type === 'sunday_dinner'

  useEffect(() => {
    onDirtyChange?.(isDirty)
  }, [isDirty, onDirtyChange])

  useEffect(() => {
    if (type !== 'appointment') {
      setValue('providerName', '')
      setValue('visitType', '')
    }
    if (type !== 'sunday_dinner') {
      setValue('cookingNames', [])
      setValue('cleaningNames', [])
      setValue('cookingDish', '')
    } else {
      // Sunday dinner uses Cooking / Cleaning instead of the generic people list.
      setValue('attendeeNames', [])
    }
  }, [type, setValue])

  const overlapWarning = useMemo(
    () =>
      samePersonOverlapWarning(
        overlapCandidates,
        {
          id: excludeEventId ?? 'draft',
          startAt,
          endAt,
          assignedMemberId,
        },
        { excludeEventId },
      ),
    [overlapCandidates, startAt, endAt, assignedMemberId, excludeEventId],
  )

  function handleCancel() {
    if (isDirty && !window.confirm('Discard your changes? Your edits will be lost.')) {
      return
    }
    onCancel()
  }

  function setDate(dateValue: string) {
    const date = parseDateInput(dateValue)
    if (!date) {
      return
    }
    const startParts = getZonedParts(startAt)
    const endParts = getZonedParts(endAt)
    const nextStart = zonedDateTimeToUtc(date.year, date.month, date.day, startParts.hour, startParts.minute, 0)
    let nextEnd = zonedDateTimeToUtc(date.year, date.month, date.day, endParts.hour, endParts.minute, 0)
    // Keep end after start when remapping to a new day with awkward times.
    if (nextEnd.getTime() <= nextStart.getTime()) {
      nextEnd = defaultEndAfter(nextStart)
    }
    setValue('startAt', nextStart, { shouldValidate: true, shouldDirty: true })
    setValue('endAt', nextEnd, { shouldValidate: true, shouldDirty: true })
  }

  function setStartTime(timeValue: string) {
    const time = parseTimeInput(timeValue)
    if (!time) {
      return
    }
    const dateParts = getZonedParts(startAt)
    const nextStart = zonedDateTimeToUtc(
      dateParts.year,
      dateParts.month,
      dateParts.day,
      time.hour,
      time.minute,
      0,
    )
    setValue('startAt', nextStart, { shouldValidate: true, shouldDirty: true })
    // If start moves to or past end, nudge end forward so the form stays valid.
    if (nextStart.getTime() >= endAt.getTime()) {
      setValue('endAt', defaultEndAfter(nextStart), { shouldValidate: true, shouldDirty: true })
    }
  }

  function setEndTime(timeValue: string) {
    const time = parseTimeInput(timeValue)
    if (!time) {
      return
    }
    // End time always uses the event's selected date (from startAt).
    const dateParts = getZonedParts(startAt)
    const nextEnd = zonedDateTimeToUtc(
      dateParts.year,
      dateParts.month,
      dateParts.day,
      time.hour,
      time.minute,
      0,
    )
    setValue('endAt', nextEnd, { shouldValidate: true, shouldDirty: true })
  }

  return (
    <form
      className={styles.form}
      data-testid="event-form"
      onSubmit={handleSubmit(async (values) => {
        await onSubmit({
          ...values,
          title: resolveEventTitle(values.title, values.type),
        })
      })}
      noValidate
    >
      <section className={styles.section} aria-labelledby="event-basics-heading">
        <h3 id="event-basics-heading" className={styles.sectionTitle}>
          Basics
        </h3>
        <Controller
          name="type"
          control={control}
          render={({ field }) => (
            <Select
              label="Event type"
              options={EVENT_TYPES.map((value) => ({
                value,
                label: EVENT_TYPE_LABELS[value],
              }))}
              name={field.name}
              value={field.value}
              onBlur={field.onBlur}
              onChange={(event) => {
                const previousType = field.value
                const nextType = event.target.value
                field.onChange(nextType)
                if (nextType === 'visit' && !getValues('location').trim()) {
                  setValue('location', DEFAULT_VISIT_LOCATION, { shouldValidate: true })
                } else if (previousType === 'visit' && nextType !== 'visit') {
                  setValue('location', '', { shouldValidate: true })
                }
              }}
              error={errors.type?.message}
            />
          )}
        />

        <Field
          label="Title (optional)"
          {...register('title')}
          error={errors.title?.message}
          required={false}
        />

        <Field
          label="Location (optional)"
          {...register('location')}
          error={errors.location?.message}
        />

        <Field
          label="Date"
          type="date"
          value={toDateInputValue(startAt)}
          onChange={(event) => setDate(event.target.value)}
          error={errors.startAt?.message}
          required
        />

        <div className={styles.row}>
          <Field
            label="Start time"
            type="time"
            step={900}
            value={toTimeInputValue(startAt)}
            onChange={(event) => setStartTime(event.target.value)}
            error={errors.startAt?.message}
            required
          />
          <Field
            label="End time"
            type="time"
            step={900}
            value={toTimeInputValue(endAt)}
            onChange={(event) => setEndTime(event.target.value)}
            error={errors.endAt?.message}
            required
          />
        </div>
      </section>

      {isSundayDinner ? (
        <section className={styles.section} aria-labelledby="event-sunday-dinner-heading">
          <h3 id="event-sunday-dinner-heading" className={styles.sectionTitle}>
            Sunday dinner
          </h3>

          <Controller
            name="cookingNames"
            control={control}
            render={({ field }) => (
              <AttendeePicker
                legend="Cooking"
                hint="Who is cooking? Optional."
                value={field.value}
                onChange={field.onChange}
                error={errors.cookingNames?.message}
                disabled={isSubmitting}
              />
            )}
          />

          <Field
            label="What are you cooking? (optional)"
            {...register('cookingDish')}
            error={errors.cookingDish?.message}
            required={false}
          />

          <Controller
            name="cleaningNames"
            control={control}
            render={({ field }) => (
              <AttendeePicker
                legend="Cleaning"
                hint="Who is cleaning up? Optional."
                value={field.value}
                onChange={field.onChange}
                error={errors.cleaningNames?.message}
                disabled={isSubmitting}
              />
            )}
          />
        </section>
      ) : (
        <section className={styles.section} aria-labelledby="event-people-heading">
          <h3 id="event-people-heading" className={styles.sectionTitle}>
            People
          </h3>

          <Controller
            name="attendeeNames"
            control={control}
            render={({ field }) => (
              <AttendeePicker
                value={field.value}
                onChange={field.onChange}
                error={errors.attendeeNames?.message}
                disabled={isSubmitting}
              />
            )}
          />
        </section>
      )}

      {type === 'appointment' ? (
        <section className={styles.section} aria-labelledby="event-appointment-heading">
          <h3 id="event-appointment-heading" className={styles.sectionTitle}>
            Appointment
          </h3>
          <Field
            label="Provider name (optional)"
            {...register('providerName')}
            error={errors.providerName?.message}
            required={false}
          />
          <Field
            label="Type of visit (optional)"
            {...register('visitType')}
            error={errors.visitType?.message}
            required={false}
          />
        </section>
      ) : null}

      <section className={styles.section} aria-labelledby="event-notes-heading">
        <h3 id="event-notes-heading" className={styles.sectionTitle}>
          Notes
        </h3>
        <Field
          as="textarea"
          label="Notes (optional)"
          rows={3}
          hint="Shown on calendar cards when the event block is tall enough."
          {...register('notes')}
          error={errors.notes?.message}
        />
      </section>

      {overlapWarning ? (
        <p className={styles.warning} role="status" data-testid="overlap-warning">
          {overlapWarning}
        </p>
      ) : null}

      {!isSundayDinner && attendeeNames.length === 0 ? (
        <p className={styles.softHint} role="status">
          Tip: pick the people involved so the family can see who is on this event at a glance.
        </p>
      ) : null}

      {isSundayDinner && cookingNames.length === 0 && cleaningNames.length === 0 ? (
        <p className={styles.softHint} role="status">
          Tip: pick who is cooking and cleaning so the family can see who is covering dinner.
        </p>
      ) : null}

      <div className={styles.actions}>
        <Button type="button" variant="secondary" onClick={handleCancel} disabled={isSubmitting}>
          Cancel
        </Button>
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? 'Saving…' : submitLabel}
        </Button>
      </div>
    </form>
  )
}

function toDateInputValue(date: Date): string {
  return formatInAppZone(date, 'yyyy-MM-dd')
}

function toTimeInputValue(date: Date): string {
  return formatInAppZone(date, 'HH:mm')
}

function parseDateInput(value: string): { year: number; month: number; day: number } | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value)
  if (!match) {
    return null
  }
  return {
    year: Number(match[1]),
    month: Number(match[2]),
    day: Number(match[3]),
  }
}

function parseTimeInput(value: string): { hour: number; minute: number } | null {
  const match = /^(\d{2}):(\d{2})$/.exec(value)
  if (!match) {
    return null
  }
  return {
    hour: Number(match[1]),
    minute: Number(match[2]),
  }
}

/** One hour later on the same local day, or the next 15-minute step near midnight. */
function defaultEndAfter(start: Date): Date {
  const parts = getZonedParts(start)
  if (parts.hour < 23) {
    return zonedDateTimeToUtc(parts.year, parts.month, parts.day, parts.hour + 1, parts.minute, 0)
  }
  if (parts.minute < 45) {
    return zonedDateTimeToUtc(parts.year, parts.month, parts.day, 23, parts.minute + 15, 0)
  }
  // 23:45 — keep a 15-minute duration into the next calendar day (validation will flag it).
  return new Date(start.getTime() + 15 * 60 * 1000)
}
