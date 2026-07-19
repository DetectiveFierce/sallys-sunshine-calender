# AGENTS.md

## Project Overview

**Sally's Sunshine Calendar** is a small, private, shared family scheduling application. It is designed for a trusted group of family members and should remain inexpensive, approachable, and easy to maintain.

The application provides:

- A shared calendar that all active family members can view.
- Desktop week and mobile day calendar layouts.
- A full-day hourly timeline with visually emphasized zones from 9:00 a.m. to 5:00 p.m.
- Events for visits, outings, appointments, Sunday dinner, Sunday dinner cleanup, and general activities.
- Optional notes on events, shown on calendar cards when the event block is tall enough.
- One responsible family member per event.
- A substitute-request workflow for events a person can no longer cover.

This is not a general-purpose calendar platform. Prefer a small, direct solution over abstractions intended for future scale.

---

## Primary Goals

1. Make the calendar simple enough for less-technical family members.
2. Keep hosting and maintenance free at expected family usage levels.
3. Keep the codebase understandable to a single maintainer.
4. Make mobile and desktop experiences equally usable.
5. Preserve privacy through invite-only authentication and server-enforced authorization.
6. Avoid unnecessary dependencies, services, and architectural layers.

---

## Approved Technology Stack

Use the following stack unless a task explicitly changes the project architecture:

- React
- TypeScript with strict mode enabled
- Vite
- React Router
- Firebase Authentication
- Cloud Firestore
- Firebase Hosting
- CSS Modules and shared CSS design tokens
- `date-fns` and `date-fns-tz`
- Zod
- React Hook Form
- Vitest and React Testing Library
- Playwright for critical end-to-end flows
- Firebase Emulator Suite for local Firebase testing
- pnpm for package management

Do not add another state-management library unless the existing approach is demonstrably insufficient. Local state, React context, and small feature hooks should be enough.

---

## Deliberate Non-Goals

Do not add the following unless they are approved as a separate product decision:

- Public account registration
- Multiple households or organizations
- Billing or subscriptions
- A custom API server
- Server-side rendering
- GraphQL
- Redux or another global state framework
- Microservices
- A general recurrence engine
- Email, SMS, or push notifications
- Chat or comments
- Medical-record storage
- Arbitrary calendar integrations
- Native mobile applications
- Offline-first synchronization beyond Firestore's normal client behavior

Do not introduce infrastructure merely because it may become useful someday.

---

## Repository Structure

Organize code by feature. Keep feature-specific logic with the feature that owns it.

```text
src/
├── app/
├── config/          # calendar constants, auth constants, family roster
├── features/
│   ├── admin/       # JSON export for administrators
│   ├── auth/
│   ├── calendar/    # week/day/list views and event cards
│   ├── coverage/    # substitute request/claim + banner
│   ├── events/      # event model, forms, repository
│   └── members/
├── shared/
│   ├── components/
│   ├── dates/
│   ├── firebase/
│   └── styles/
└── test/
```

### Placement Rules

- Put page composition and routing in `src/app`.
- Put calendar configuration and the family attendee roster in `src/config`.
- Put code used by only one feature inside that feature.
- Put coverage request, cancel, and claim persistence in `features/coverage`.
- Put a component in `shared/components` only after it is genuinely reused.
- Put Firebase calls in repositories or service modules, not in visual components.
- Put date and timezone calculations in dedicated utilities.
- Put Firestore converters near Firebase infrastructure or the owning model.
- Put validation schemas beside the domain model they validate.
- Avoid catch-all files named `utils.ts`, `helpers.ts`, `common.ts`, or `misc.ts`.
- Do not create a new file for a trivial one-line helper unless it has clear domain meaning.

---

## Domain Rules

### Calendar

- The calendar represents one shared household calendar.
- Desktop defaults to a week view.
- Mobile defaults to a day view.
- All 24 hours remain available.
- The initial view scrolls near 9:00 a.m.
- The following zones are visual aids, not scheduling restrictions:
  - 9:00 a.m.–12:00 p.m.
  - 12:00 p.m.–3:00 p.m.
  - 3:00 p.m.–5:00 p.m.
- Major grid rows represent one hour.
- Event times use 15-minute increments.
- Overlapping events are allowed.
- Warn, but do not block, when one person is assigned to overlapping events.

### Event Types

Supported event types are:

- `visit`
- `outing`
- `appointment`
- `sunday_dinner`
- `sunday_cleanup`
- `general`

All event types share one event model.

Appointments require:

- Provider name
- Type of visit
- Start time
- End time

All events support optional notes. Notes always appear in event details and edit views, and also on calendar cards when the event block is tall enough.

### Responsibility

- Each event has zero or one currently responsible member.
- An unassigned event may be claimed by an active member.
- The event creator and responsible member are separate concepts.
- Administrators may correct any assignment.

### Coverage Requests

- Only an assigned active event can request coverage.
- A coverage request records the original responsible member.
- An open request remains attached to the event.
- Claiming coverage changes the current responsible member.
- The original member remains recorded for display and auditing.
- Claiming must use a Firestore transaction.
- The first successful claim wins.
- Open coverage requests must be visible in a prominent in-app list or banner.

### Cancellation

Use soft cancellation through an event status instead of immediately deleting event records. Cancelled events should not appear in the normal calendar query.

---

## Data and Time Handling

- Store event times as Firestore timestamps in UTC.
- Render and edit times in the configured application timezone.
- The default application timezone is `America/Chicago`.
- Never derive date-only behavior by slicing ISO strings.
- Use shared timezone-aware date utilities.
- Test daylight-saving-time boundaries.
- Firestore timestamps and server timestamps are the source of truth for persisted time data.

---

## Firebase Rules

Security must not depend on hidden buttons or client-side checks.

- Require authentication for all application data.
- Require an active member document for calendar access.
- Restrict member administration to administrators.
- Allow members to create events only with valid fields.
- Allow edits according to event ownership, responsibility, or administrator status.
- Validate event types, statuses, timestamps, and coverage transitions in Firestore Security Rules.
- Prevent clients from arbitrarily changing `createdBy`, `createdAt`, or the original coverage requester.
- Test rules with the Firebase Emulator Suite.

Never commit Firebase secrets that are actually private. Firebase web configuration values may be public, but service-account credentials must never enter the repository.

---

## React and TypeScript Conventions

- Enable TypeScript strict mode.
- Do not use `any` unless interacting with an untyped boundary, and document why.
- Prefer named types for domain objects.
- Use discriminated unions when event-type-specific behavior benefits from them.
- Keep components focused on rendering and user interaction.
- Move persistence, validation, and calendar layout calculations out of components.
- Prefer controlled domain hooks over deeply nested prop drilling.
- Avoid a global context that rerenders the entire application for every calendar update.
- Prefer explicit props and readable code over clever generic abstractions.
- Do not prematurely memoize components. Add memoization only after measuring or identifying a clear rerender problem.
- Use semantic HTML before adding ARIA.

---

## Styling and Responsive Design

- Use CSS Modules for feature and component styles.
- Use shared CSS custom properties for spacing, typography, color, and breakpoints.
- Do not introduce a component framework without approval.
- Maintain at least 44-by-44-pixel touch targets for primary controls.
- Never rely on color alone to communicate event type or coverage status.
- Ensure keyboard focus is visible.
- Use readable text sizes and sufficient contrast.
- Avoid forcing desktop week layout into a narrow viewport.
- Mobile event creation and detail views should use a full-height sheet or similarly spacious layout.

Calendar event cards should show only the information needed for quick scanning:

- Event type or title
- Time
- Responsible member
- Coverage status when applicable
- Notes when the card is tall enough

---

## Forms and Validation

- Use React Hook Form for event forms.
- Use Zod as the shared validation definition where practical.
- Validate on both the client and in Firestore Security Rules.
- Display validation errors next to the relevant field.
- Preserve entered values after recoverable save failures.
- Disable duplicate submission while a save is in progress.
- Ask for confirmation before cancelling an event or discarding meaningful edits.
- Appointment-only fields should not be persisted for non-appointment events.

---

## Accessibility

Every completed feature must work with:

- Keyboard navigation
- Visible focus states
- Screen-reader labels for icon buttons
- Text labels in addition to category colors
- Meaningful error messages
- Proper dialog or sheet focus management
- Logical heading order

Do not build custom select, checkbox, radio, or button behavior when a native control is sufficient.

---

## Error, Loading, and Offline States

Every Firestore-backed screen must account for:

- Initial loading
- Empty results
- Permission failure
- Network failure
- Save in progress
- Save failure
- Stale coverage requests that another user already claimed

Errors shown to family members should be plain-language and actionable. Log developer details separately where useful.

---

## Testing Expectations

### Unit Tests

Prioritize tests for:

- Timezone conversion
- Visible week and day ranges
- Event layout calculations
- Zone boundaries
- Event validation
- Appointment-specific validation
- Overlap warnings
- Coverage state transitions

### Component Tests

Cover:

- Event form field changes by event type
- Notes on calendar cards only when the card is tall enough
- Coverage badges and actions
- Mobile and desktop navigation controls
- Empty, loading, and error states

### Security Rule Tests

Cover:

- Unauthenticated access denied
- Inactive member access denied
- Member read access
- Valid event creation
- Invalid event shape rejected
- Unauthorized event edits rejected
- Administrator overrides
- Valid and invalid coverage claims

### End-to-End Tests

At minimum, maintain Playwright coverage for:

1. Sign in and view the shared calendar.
2. Create and edit a normal event.
3. Create an appointment with provider information.
4. Confirm notes appear in event details (and on tall calendar cards when space allows).
5. Request a substitute.
6. Claim an open substitute request as another member.
7. Verify two users cannot both claim the same request.
8. Use the mobile day view at a narrow viewport.

Do not chase arbitrary code-coverage percentages. Test the workflows that would most disrupt the family if broken.

---

## Local Development

Expected commands should remain conventional:

```bash
pnpm install
pnpm dev
pnpm build
pnpm lint
pnpm typecheck
pnpm test
pnpm test:e2e
pnpm emulators
```

When adding or changing scripts, update the README and keep names predictable.

Tooling configs (ESLint, Playwright, Vitest rules, TypeScript project refs) live in `tooling/`. Historical product docs live in `docs/`. Keep the repository root limited to entry points (`package.json`, `vite.config.ts`, `index.html`, `firebase.json`, `README.md`, `AGENTS.md`).

Use Firebase emulators for development whenever a change writes data or depends on security rules. Avoid testing destructive workflows against production data.

---

## Dependency Policy

Before adding a dependency, confirm that it:

1. Solves a current requirement.
2. Avoids a significant amount of error-prone code.
3. Is actively maintained.
4. Works in the browser without new infrastructure.
5. Does not duplicate an existing dependency.

Prefer a small utility library over a large framework when only a small capability is needed.

Do not add a general calendar package unless the custom calendar implementation has been proven inadequate. The required three-zone layout and mobile behavior are intentionally application-specific.

---

## Performance Guidance

- Query only the currently visible date range plus a small intentional buffer.
- Do not listen to the entire event collection.
- Unsubscribe from realtime listeners when views change or unmount.
- Keep Firestore documents small.
- Avoid storing computed display strings.
- Compute event card layout from normalized event data.
- Use Firestore indexes intentionally and keep index definitions in source control.

Family-scale usage does not justify complex caching or pagination systems unless a measurable problem appears.

---

## Change Discipline

For every meaningful change:

1. Identify the user-visible behavior being changed.
2. Keep the implementation within the established feature boundary.
3. Update types and validation together.
4. Update Firestore rules when persistence permissions or valid shapes change.
5. Add or update tests for important behavior.
6. Verify both desktop and mobile layouts.
7. Keep documentation consistent with the implementation.

Avoid broad refactors mixed into feature work unless they are required for correctness.

---

## Definition of Done

A change is complete when:

- The requested behavior works.
- Type checking passes.
- Linting passes.
- Relevant tests pass.
- Firestore rules remain correct and tested when affected.
- Loading, empty, and error states are handled.
- The feature is usable by keyboard.
- The feature works at desktop and mobile widths.
- Documentation is updated when commands, architecture, or behavior changes.

---

## Product Decision Priority

When requirements conflict, use this order:

1. Privacy and data integrity
2. Simplicity for family members
3. Correct behavior on mobile
4. Maintainability
5. Free or negligible operating cost
6. Developer convenience
7. Extensibility for hypothetical future use

When uncertain, choose the smallest design that safely satisfies the current family workflow.
