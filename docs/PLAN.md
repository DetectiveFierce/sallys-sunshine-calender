# Sally's Sunshine Calendar — Implementation Plan

> **Status (2026):** MVP complete. This document is retained as the original product and architecture reference. Day-to-day conventions live in `AGENTS.md` (repo root); setup and operations live in `README.md`. Tooling configs live in `tooling/`. Do not treat unchecked boxes below as open work unless you intentionally reopen a phase.

## 1. Project Summary

Sally's Sunshine Calendar is a private, shared family calendar for coordinating visits, outings, appointments, Sunday dinner responsibilities, cleanup, and other events.

The application should be easy for family members to understand without training. It should work well on phones and computers, remain free to host at expected usage levels, and use a codebase that one maintainer can confidently update.

This plan defines the first production-ready version of the application. Features outside this plan should be treated as later enhancements rather than assumed requirements.

---

## 2. Product Goals

### Primary Goals

- Give every family member one reliable shared calendar.
- Make it quick to see who is responsible for each event.
- Make event creation simple and consistent.
- Support detailed appointments without making every event form complicated.
- Let a person request a substitute when they can no longer attend.
- Make open substitute requests visible to the whole family.
- Keep notes available in event details and on calendar cards when space allows.
- Deliver a mobile experience designed for a phone rather than a compressed desktop calendar.
- Keep hosting, authentication, storage, and realtime updates within a free managed platform.

### Success Indicators

The first version is successful when family members can independently:

1. Sign in.
2. Find the current day or week.
3. Understand the three daytime scheduling zones.
4. Create an event in under one minute.
5. Open an event and read its notes.
6. Request coverage for an event.
7. Claim an open coverage request.
8. Use the core workflow comfortably from a phone.

---

## 3. Scope

### Included in the MVP

- Invite-only family accounts
- One shared calendar
- Desktop week view
- Mobile day view
- Full 24-hour timeline
- Initial scroll near 9:00 a.m.
- Visual zones for 9:00–12:00, 12:00–3:00, and 3:00–5:00
- 15-minute event time increments
- Event creation, editing, viewing, and cancellation
- Visit events
- Outing events
- Appointment events
- Sunday dinner events
- Sunday dinner cleanup events
- General events
- Optional notes for every event
- One responsible person per event
- Unassigned events
- Same-person overlap warnings
- Open substitute requests
- Coverage claiming
- Realtime calendar updates
- In-app coverage alerts
- Admin-only member management through Firebase Console for the initial release
- Admin data export to JSON

### Deferred Until Proven Necessary

- Email notifications
- Text-message notifications
- Browser push notifications
- Recurring event series
- Calendar imports or exports such as Google Calendar or iCalendar
- Multiple households
- Public registration
- Multiple assignees on one event
- Chat or comment threads
- Native iOS or Android applications
- Custom server-side API
- Advanced analytics
- Automatic scheduled backups
- Rich-text notes or file attachments

---

## 4. Locked Product Decisions

| Area | Decision |
|---|---|
| Application name | Sally's Sunshine Calendar |
| Audience | A small, trusted family group |
| Registration | No public sign-up |
| Account creation | Administrator creates accounts manually |
| Shared calendars | One |
| Desktop default | Week view |
| Mobile default | Day view |
| Visible time | All 24 hours |
| Initial scroll | Near 9:00 a.m. |
| Time precision | 15-minute increments |
| Zone behavior | Visual grouping only |
| Assignment | Zero or one responsible member |
| Overlap behavior | Warn for the same person; do not block |
| Notes | Visible in details; on calendar cards when the block is tall enough |
| Coverage claims | First successful claim wins |
| Recurrence | Deferred; use duplicate and copy-to-next-Sunday actions |
| Cancellation | Soft cancellation |
| Notification MVP | Realtime in-app status only |
| Application timezone | America/Chicago |
| Hosting | Firebase Hosting |
| Authentication | Firebase Authentication |
| Database | Cloud Firestore |
| Frontend | React, TypeScript, and Vite |
| Package manager | pnpm |

---

## 5. User Roles

### Member

An active member can:

- View the calendar.
- Open full event details.
- Create an event.
- Edit an event they created or are responsible for.
- Cancel an event they created or are responsible for.
- Claim an unassigned event.
- Request a substitute for an event assigned to them.
- Cancel their own open substitute request.
- Claim another person's open substitute request.

### Administrator

An administrator can do everything a member can, plus:

- Correct or edit any event.
- Cancel any event.
- Reassign responsibility.
- Activate or deactivate family members.
- Export calendar data.
- Resolve data mistakes.

For the MVP, account creation and role changes may be performed in the Firebase Console rather than in an application administration screen.

---

## 6. User Experience Plan

## 6.1 Authentication

The sign-in page should contain:

- Application name
- Friendly introductory text
- Email field
- Password field
- Sign-in button
- Plain-language error message

Do not expose a public registration path.

After authentication:

- Load the member profile.
- Confirm that the member is active.
- Route active members to the calendar.
- Show an access message for missing or inactive profiles.

## 6.2 Desktop Calendar

The desktop calendar should provide:

- Seven day columns.
- A vertical timeline covering midnight through midnight.
- Sticky day headers.
- Sticky time labels.
- Previous week, Today, and Next week controls.
- A date-range heading.
- An add-event button.
- Three gently differentiated daytime zones.
- Clear hour rows.
- Event placement proportional to start and end time.
- Side-by-side placement for overlaps where space permits.

The view should initially scroll to approximately 8:30 a.m. while preserving access to the entire day.

## 6.3 Mobile Calendar

The mobile calendar should provide:

- One day at a time.
- A compact horizontal date selector.
- Previous day, Today, and Next day controls.
- The full vertical timeline.
- The same visual daytime zones.
- A prominent add-event button.
- Event details in a spacious sheet or page.
- Event editing in a spacious sheet or page.
- A visible open-coverage summary above the timeline when necessary.

Do not attempt to display the full seven-column week at phone width.

## 6.4 Calendar Cards

A calendar card may show:

- Event title or type
- Start and end time
- Responsible member name or “Unassigned”
- Appointment provider when enough space is available
- Notes when the card is tall enough
- “Substitute needed” status
- “Covered for [name]” status

A calendar card must not show:

- Long appointment details
- Internal IDs
- Audit timestamps

## 6.5 Event Creation

Users may start event creation by:

- Selecting an empty time slot.
- Selecting the global add-event button.
- Duplicating an existing event.
- Copying an eligible event to the next Sunday.

Selecting a time slot pre-fills:

- Date
- Start time
- End time one hour later
- Current member as responsible person

## 6.6 Event Detail View

The detail view should show:

- Event type
- Title
- Date and time
- Responsible member
- Location when present
- Appointment provider and visit type when applicable
- Notes when present
- Coverage state
- Who originally needed coverage
- Who is covering when claimed
- Edit, cancel, request coverage, cancel request, or claim actions when permitted

## 6.7 Coverage Experience

An assigned member can select:

**I can't make it — request a substitute**

The request may contain a short optional message.

Open requests should appear:

- On the event card.
- In a visible “Needs coverage” section.
- In realtime for other signed-in members.

Another member can select:

**I can cover this**

After a successful claim:

- The replacement becomes responsible.
- The original member remains recorded.
- The event shows that the replacement is covering for the original member.
- The request is no longer listed as open.

If another person already claimed it, show a friendly message and reload the event state.

---

## 7. Event Model

Use one event collection and one shared event model.

```ts
type EventType =
  | "visit"
  | "outing"
  | "appointment"
  | "sunday_dinner"
  | "sunday_cleanup"
  | "general";

type EventStatus = "active" | "cancelled";

type CoverageStatus = "needed" | "covered";

type CalendarEvent = {
  id: string;
  type: EventType;
  title: string;
  location: string | null;
  startAt: Timestamp;
  endAt: Timestamp;
  assignedMemberId: string | null;
  appointmentDetails: {
    providerName: string;
    visitType: string;
  } | null;
  notes: string;
  coverage: {
    status: CoverageStatus;
    originalMemberId: string;
    replacementMemberId: string | null;
    requestedAt: Timestamp;
    coveredAt: Timestamp | null;
    message: string;
  } | null;
  status: EventStatus;
  createdBy: string;
  lastUpdatedBy: string;
  createdAt: Timestamp;
  updatedAt: Timestamp;
};
```

### Validation Rules

- `endAt` must be later than `startAt`.
- Start and end times should align to 15-minute increments.
- `type` must be one of the supported event types.
- `title` must be present and reasonably limited in length.
- Appointment events require non-empty provider and visit-type fields.
- Non-appointment events must store `appointmentDetails` as `null`.
- Assigned member IDs must reference active members when written.
- Coverage may be requested only for active, assigned events.
- A covered request must identify a replacement member.
- The replacement member cannot equal the original member.
- Cancelled events cannot accept new coverage requests.

---

## 8. Member Model

```ts
type MemberRole = "admin" | "member";

type Member = {
  id: string;
  displayName: string;
  email: string;
  role: MemberRole;
  active: boolean;
  createdAt: Timestamp;
  updatedAt: Timestamp;
};
```

Member documents use the Firebase Authentication UID as the document ID.

---

## 9. Firestore Structure

```text
members/{memberId}
events/{eventId}
```

Avoid additional collections until a concrete workflow requires them.

### Expected Queries

- Active members ordered by display name.
- Active events intersecting the visible date range.
- Active events with `coverage.status == "needed"`.
- Optional administrator export of all event records.

Keep Firestore index definitions in `firebase/firestore.indexes.json`.

---

## 10. Security Rules Plan

Security Rules must enforce:

### Global Access

- The request is authenticated.
- A matching active member profile exists.

### Member Documents

- Active members can read basic member profiles.
- Only administrators can create, deactivate, or change roles.
- Members cannot grant themselves administrator access.

### Event Creation

- The event shape is valid.
- `createdBy` equals the authenticated user.
- `lastUpdatedBy` equals the authenticated user.
- The event starts before it ends.
- Appointment details match the event type.
- Coverage is either absent or valid for the initial state.

### Event Editing

Allow an edit when the user is:

- An administrator.
- The event creator.
- The current responsible member for permitted workflow changes.

Protect immutable or controlled fields:

- `createdBy`
- `createdAt`
- Original coverage member after request creation
- Replacement member except through a valid claim transition

### Coverage Claim

A valid claim must:

- Start from an open request.
- Be made by an active member other than the original member.
- Set the replacement member to the authenticated user.
- Change coverage status to covered.
- Change the event's assigned member to the authenticated user.
- Preserve the original member.

Use a Firestore transaction in the client and validate the final transition in Security Rules.

---

## 11. Application Architecture

```text
sallys-sunshine-calendar/
├── public/
│   ├── favicon.svg
│   ├── manifest.webmanifest
│   └── icons/
├── src/
│   ├── main.tsx
│   ├── app/
│   │   ├── App.tsx
│   │   ├── AppProviders.tsx
│   │   ├── AuthenticatedRoute.tsx
│   │   └── routes.tsx
│   ├── config/
│   │   └── calendar.ts
│   ├── features/
│   │   ├── auth/
│   │   ├── calendar/
│   │   ├── coverage/
│   │   ├── events/
│   │   └── members/
│   ├── shared/
│   │   ├── components/
│   │   ├── dates/
│   │   ├── firebase/
│   │   └── styles/
│   └── test/
├── firebase/
│   ├── firestore.rules
│   ├── firestore.indexes.json
│   └── emulator-data/
├── e2e/
├── AGENTS.md
├── README.md
├── docs/PLAN.md
├── tooling/          # ESLint, Playwright, Vitest rules, TS configs
├── firebase.json
├── package.json
├── tsconfig.json
└── vite.config.ts
```

### Architectural Boundaries

- Components render interface and call feature actions.
- Repositories own Firestore reads and writes.
- Hooks coordinate realtime subscriptions and React state.
- Zod schemas validate form and domain input.
- Firestore Security Rules validate persisted authorization and transitions.
- Calendar layout functions calculate placement without depending on React.
- Shared date utilities own all timezone conversion.

---

## 12. Implementation Phases

## Phase 0 — Repository and Tooling

### Tasks

- Initialize a Vite React TypeScript project.
- Enable TypeScript strict mode.
- Configure ESLint.
- Configure Vitest and React Testing Library.
- Configure Playwright.
- Add Firebase project configuration through environment variables.
- Add Firebase Emulator Suite configuration.
- Add formatting and type-check scripts.
- Add base README instructions.
- Commit `AGENTS.md` and `PLAN.md`.

### Exit Criteria

- `pnpm dev` launches the application.
- `pnpm build` succeeds.
- `pnpm typecheck` succeeds.
- Unit and end-to-end test commands run.
- Firebase emulators launch locally.

---

## Phase 1 — Design Foundation and Application Shell

### Tasks

- Define color, spacing, typography, radius, and breakpoint tokens.
- Build the authenticated application shell.
- Build responsive navigation and page layout.
- Add loading and error presentation components.
- Add reusable button, field, select, dialog, and sheet primitives only as needed.
- Add the application name and visual identity.

### Exit Criteria

- The shell works at phone and desktop widths.
- Keyboard focus is visible.
- Shared controls have consistent styling.
- No feature-specific logic has leaked into shared UI components.

---

## Phase 2 — Authentication and Members

### Tasks

- Configure Firebase Authentication with email and password.
- Create the sign-in page.
- Implement authentication state handling.
- Load the signed-in user's member profile.
- Reject inactive or missing members.
- Implement sign out.
- Create a member repository.
- Load active members for assignment dropdowns.
- Write initial member Security Rules and emulator tests.

### Exit Criteria

- An active member can sign in and reach the application.
- An inactive or unregistered authenticated user cannot access calendar data.
- Member profiles are readable only as allowed.
- Sign-in failures are understandable.

---

## Phase 3 — Date, Timezone, and Calendar Foundation

### Tasks

- Add the configured timezone constant.
- Implement timezone-safe date helpers.
- Implement week-range and day-range helpers.
- Implement 15-minute rounding.
- Implement hour and minute layout calculations.
- Implement overlap grouping and column placement.
- Add unit tests for date and layout utilities.
- Test daylight-saving-time transitions.

### Exit Criteria

- Visible ranges are correct in `America/Chicago`.
- Event positions match their times.
- Overlap layout is deterministic.
- Daylight-saving transitions do not corrupt dates or event durations.

---

## Phase 4 — Read-Only Calendar

### Tasks

- Build the desktop week calendar.
- Build the mobile day calendar.
- Add all 24 hours.
- Add initial scroll near 9:00 a.m.
- Add the three visual zones.
- Add calendar navigation.
- Add a visible-range event repository query.
- Subscribe to realtime updates for the visible range.
- Render event cards.
- Add loading, empty, permission, and network states.

### Exit Criteria

- Desktop displays a usable seven-day week.
- Mobile displays one usable day.
- All hours remain accessible.
- Events update without a page refresh.
- Notes appear on calendar cards only when the event block is tall enough.
- Subscriptions are cleaned up when the range changes.

---

## Phase 5 — Event Creation and Editing

### Tasks

- Define event types and schemas.
- Build the shared event form.
- Add event-type dropdown behavior.
- Add appointment-only fields.
- Add responsible-member selection.
- Add unassigned events.
- Add optional location and notes.
- Add create and update repositories.
- Add soft cancellation.
- Add permission-aware actions.
- Add duplicate event.
- Add copy-to-next-Sunday.
- Add overlap warnings for the selected responsible member.
- Add Firestore event rules and rule tests.

### Exit Criteria

- Members can create every supported event type.
- Appointment validation is enforced.
- Notes persist and appear only in event details.
- Authorized members can edit or cancel events.
- Unauthorized edits fail at the database-rule level.
- Overlaps warn without blocking save.

---

## Phase 6 — Coverage Requests

### Tasks

- Add the request-coverage action.
- Add optional coverage messages.
- Add coverage state to event details.
- Add calendar-card coverage badges.
- Add a “Needs coverage” summary.
- Add the claim-coverage transaction.
- Add cancel-request behavior.
- Add covered-for display.
- Add stale-claim handling.
- Add Security Rules for valid coverage transitions.
- Add emulator and end-to-end tests for competing claims.

### Exit Criteria

- An assigned member can request coverage.
- All members see open requests in realtime.
- Another member can successfully claim an open request.
- Only one competing claim succeeds.
- Original and replacement members remain correctly recorded.

---

## Phase 7 — Administration, Export, and Recovery

### Tasks

- Add an admin-only export action.
- Export members and events to a dated JSON file.
- Document how to create and deactivate users through Firebase Console.
- Document how to restore data manually for the MVP.
- Add confirmation and error handling around export.

### Exit Criteria

- Administrators can download a readable backup file.
- Non-administrators cannot access the export action.
- The README documents the manual account and recovery process.

---

## Phase 8 — Accessibility, Reliability, and Release

### Tasks

- Perform keyboard-only testing.
- Verify screen-reader names for icon buttons.
- Verify focus trapping and restoration in dialogs or sheets.
- Check contrast and non-color status indicators.
- Test narrow phone widths and large desktop widths.
- Test slow network and offline transitions.
- Test realtime changes from two signed-in sessions.
- Add friendly production error messages.
- Validate production Firestore indexes and rules.
- Deploy to Firebase Hosting.
- Complete a family acceptance walkthrough.

### Exit Criteria

- All critical workflows pass on desktop and mobile.
- Security Rule tests pass.
- End-to-end tests pass.
- Production deployment is reachable only through authenticated application flows.
- Family members can complete the core workflows without developer assistance.

---

## 13. Testing Plan

### Unit Test Priorities

- Visible week calculations
- Visible day calculations
- Timezone formatting and conversion
- Daylight-saving-time behavior
- 15-minute rounding
- Calendar positioning
- Overlap grouping
- Event schema validation
- Appointment fields
- Coverage transitions

### Component Test Priorities

- Event cards show notes only when tall enough
- Event details include notes
- Event type changes update form fields
- Appointment validation messages
- Coverage buttons appear only for permitted users
- Loading, empty, and error states
- Mobile date navigation

### Emulator Test Priorities

- Unauthenticated reads rejected
- Inactive member reads rejected
- Valid member reads accepted
- Valid event writes accepted
- Invalid event shapes rejected
- Unauthorized edits rejected
- Admin corrections accepted
- Invalid coverage transitions rejected
- First claim accepted and second claim rejected

### End-to-End Test Priorities

- Authentication
- Calendar navigation
- Event creation
- Appointment creation
- Event editing
- Soft cancellation
- Notes visibility rules
- Substitute request
- Substitute claim
- Concurrent claims
- Mobile day view

---

## 14. Deployment Plan

### Environments

Maintain at least:

- Local development using Firebase emulators
- Production using Firebase managed services

A separate hosted staging project is optional and not required for the first family release.

### Production Deployment

- Build the Vite application.
- Deploy static files to Firebase Hosting.
- Deploy Firestore Security Rules.
- Deploy Firestore indexes.
- Confirm authorized domains in Firebase Authentication.
- Create family accounts manually.
- Create corresponding member documents.
- Verify an administrator account.
- Run a smoke test from both phone and desktop.

### Ongoing Maintenance

- Review dependency updates periodically.
- Export a JSON backup after major calendar changes or at a comfortable regular interval.
- Deactivate accounts no longer needed.
- Monitor Firebase usage occasionally.
- Keep Security Rules, indexes, and documentation in the repository.

---

## 15. Risks and Mitigations

### Risk: Calendar UI Becomes Too Complex

**Mitigation:** Keep desktop and mobile layouts separate. Avoid a general recurrence system and avoid supporting multiple calendar modes in the MVP.

### Risk: Notes Reveal Sensitive Information

**Mitigation:** Notes appear on cards only when the event block is tall enough, and all active family members can already read full event details. Encourage minimal personal information.

### Risk: Two Members Claim the Same Event

**Mitigation:** Use a Firestore transaction and Security Rule validation so only the first valid claim succeeds.

### Risk: Timezone or Daylight-Saving Bugs

**Mitigation:** Use one configured timezone, centralized utilities, UTC storage, and explicit DST tests.

### Risk: Client-Side Permission Checks Are Bypassed

**Mitigation:** Enforce every important authorization and transition in Firestore Security Rules.

### Risk: Free-Tier Usage Is Wasted by Broad Listeners

**Mitigation:** Subscribe only to visible date ranges and open coverage queries. Unsubscribe when the view changes.

### Risk: Family Members Find the Form Confusing

**Mitigation:** Use one short form with conditional appointment fields, sensible defaults, native controls, and plain-language labels.

### Risk: Codebase Accumulates Unnecessary Abstractions

**Mitigation:** Follow `AGENTS.md`, organize by feature, and require a current use case before adding infrastructure or dependencies.

---

## 16. MVP Acceptance Checklist

The MVP is ready for family use when all of the following are true:

### Access

- [ ] There is no public registration page.
- [ ] Active members can sign in.
- [ ] Inactive or missing members cannot access calendar data.
- [ ] Members can sign out.

### Calendar

- [ ] Desktop displays a week view.
- [ ] Mobile displays a day view.
- [ ] All 24 hours are accessible.
- [ ] The view initially positions near 9:00 a.m.
- [ ] The three requested daytime zones are visually distinct.
- [ ] Calendar navigation works.
- [ ] Realtime event updates work.

### Events

- [ ] Every supported event type can be created.
- [ ] Appointments require provider and visit type.
- [ ] Events use start and end times.
- [ ] Events can be assigned or unassigned.
- [ ] Same-person overlaps produce a warning.
- [ ] Notes can be added to every event type.
- [ ] Notes appear on calendar cards when the event block is tall enough.
- [ ] Notes do appear in event details.
- [ ] Authorized users can edit and cancel events.
- [ ] Duplicate and copy-to-next-Sunday actions work.

### Coverage

- [ ] An assigned member can request a substitute.
- [ ] Open requests are clearly visible.
- [ ] Another member can claim a request.
- [ ] Only one concurrent claim succeeds.
- [ ] The original and replacement members are recorded.
- [ ] Covered events display who is covering for whom.

### Quality

- [ ] Core workflows work at phone and desktop widths.
- [ ] Keyboard navigation works.
- [ ] Status is not communicated by color alone.
- [ ] Loading and error states are understandable.
- [ ] Type checking passes.
- [ ] Linting passes.
- [ ] Unit tests pass.
- [ ] Security Rule tests pass.
- [ ] End-to-end critical-path tests pass.
- [ ] Production deployment succeeds.
- [ ] An administrator can export calendar data.

---

## 17. Post-MVP Evaluation

After the family has used the application for several weeks, evaluate actual friction before adding features.

Potential later enhancements, in likely priority order:

1. Optional email notifications for open coverage requests.
2. A simple in-app member administration screen.
3. An agenda view for upcoming events.
4. Import support for exported JSON backups.
5. Carefully scoped recurring Sunday events.
6. Optional multiple participants when one responsible person proves insufficient.
7. Installable progressive-web-app improvements.

Do not implement these based solely on speculation. Add them only when repeated family usage demonstrates a clear need.
