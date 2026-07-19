import { useEffect, useMemo } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import type { Member } from '@/features/members/member'
import { Button, Field, Select } from '@/shared/components'
import { formatInAppZone, zonedDateTimeToUtc } from '@/shared/dates'
import { AttendeePicker } from './AttendeePicker'
import { EVENT_TYPES, EVENT_TYPE_LABELS } from './event'
import { eventFormSchema, type EventFormValues } from './eventSchema'
import {
  samePersonOverlapWarning,
  type OverlapCandidate,
} from './overlapWarning'
import styles from './EventForm.module.css'

export type EventFormProps = {
  defaultValues: EventFormValues
  members: Member[]
  submitLabel: string
  onSubmit: (values: EventFormValues) => Promise<void>
  onCancel: () => void
  overlapCandidates?: OverlapCandidate[]
  excludeEventId?: string | undefined
}

export function EventForm({
  defaultValues,
  members,
  submitLabel,
  onSubmit,
  onCancel,
  overlapCandidates = [],
  excludeEventId,
}: EventFormProps) {
  const {
    control,
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<EventFormValues>({
    resolver: zodResolver(eventFormSchema),
    defaultValues,
  })

  const type = watch('type')
  const startAt = watch('startAt')
  const endAt = watch('endAt')
  const assignedMemberId = watch('assignedMemberId')
  const attendeeNames = watch('attendeeNames')

  useEffect(() => {
    if (type !== 'appointment') {
      setValue('providerName', '')
      setValue('visitType', '')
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

  return (
    <form
      className={styles.form}
      data-testid="event-form"
      onSubmit={handleSubmit(async (values) => {
        await onSubmit(values)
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
              onChange={(event) => field.onChange(event.target.value)}
              error={errors.type?.message}
            />
          )}
        />

        <Field label="Title" {...register('title')} error={errors.title?.message} required />

        <Field
          label="Location (optional)"
          {...register('location')}
          error={errors.location?.message}
        />

        <div className={styles.row}>
          <Field
            label="Start"
            type="datetime-local"
            value={toLocalInputValue(startAt)}
            onChange={(event) => {
              const next = fromLocalInputValue(event.target.value)
              if (next) {
                setValue('startAt', next, { shouldValidate: true })
              }
            }}
            error={errors.startAt?.message}
            required
          />
          <Field
            label="End"
            type="datetime-local"
            value={toLocalInputValue(endAt)}
            onChange={(event) => {
              const next = fromLocalInputValue(event.target.value)
              if (next) {
                setValue('endAt', next, { shouldValidate: true })
              }
            }}
            error={errors.endAt?.message}
            required
          />
        </div>
      </section>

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

        {members.length > 1 ? (
          <Controller
            name="assignedMemberId"
            control={control}
            render={({ field }) => (
              <Select
                label="Responsible (coverage)"
                options={[
                  { value: '', label: 'Unassigned' },
                  ...members.map((member) => ({ value: member.id, label: member.displayName })),
                ]}
                name={field.name}
                value={field.value ?? ''}
                onBlur={field.onBlur}
                onChange={(event) => {
                  const value = event.target.value
                  field.onChange(value ? value : null)
                }}
                error={errors.assignedMemberId?.message}
                hint="Who is on the hook if a substitute is needed."
              />
            )}
          />
        ) : null}
      </section>

      {type === 'appointment' ? (
        <section className={styles.section} aria-labelledby="event-appointment-heading">
          <h3 id="event-appointment-heading" className={styles.sectionTitle}>
            Appointment
          </h3>
          <Field
            label="Provider name"
            {...register('providerName')}
            error={errors.providerName?.message}
            required
          />
          <Field
            label="Type of visit"
            {...register('visitType')}
            error={errors.visitType?.message}
            required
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
          hint="Private details stay here — never shown on calendar cards."
          {...register('notes')}
          error={errors.notes?.message}
        />
      </section>

      {overlapWarning ? (
        <p className={styles.warning} role="status" data-testid="overlap-warning">
          {overlapWarning}
        </p>
      ) : null}

      {attendeeNames.length === 0 ? (
        <p className={styles.softHint} role="status">
          Tip: pick who is going so the family can see attendance at a glance.
        </p>
      ) : null}

      <div className={styles.actions}>
        <Button type="button" variant="secondary" onClick={onCancel} disabled={isSubmitting}>
          Cancel
        </Button>
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? 'Saving…' : submitLabel}
        </Button>
      </div>
    </form>
  )
}

function toLocalInputValue(date: Date): string {
  return formatInAppZone(date, "yyyy-MM-dd'T'HH:mm")
}

function fromLocalInputValue(value: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(value)
  if (!match) {
    return null
  }
  return zonedDateTimeToUtc(
    Number(match[1]),
    Number(match[2]),
    Number(match[3]),
    Number(match[4]),
    Number(match[5]),
    0,
  )
}
