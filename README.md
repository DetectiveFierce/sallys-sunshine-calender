# Sally's Sunshine Calendar

A private, shared family calendar for coordinating visits, outings, appointments, Sunday dinner, cleanup, and other household events.

Coding conventions live in `AGENTS.md`. The historical product plan is in `docs/PLAN.md` (MVP complete — reference only).

## Stack

- React + TypeScript (strict) + Vite
- React Router
- Firebase Authentication, Cloud Firestore, Firebase Hosting
- CSS Modules and shared design tokens
- `date-fns` / `date-fns-tz`, Zod, React Hook Form
- Vitest + React Testing Library
- Playwright
- Firebase Emulator Suite
- **pnpm** for package management

## Prerequisites

- Node.js 20+
- [pnpm](https://pnpm.io/) 9+
- JDK 21+ (required by the Firebase Emulator Suite)

```bash
# Install pnpm if needed (example)
curl -fsSL https://get.pnpm.io/install.sh | sh -
```

If `java -version` reports an older release, point `JAVA_HOME` at a JDK 21+ install before running emulators:

```bash
export JAVA_HOME=/usr/lib/jvm/java-26-openjdk   # example path
export PATH="$JAVA_HOME/bin:$PATH"
```

## Getting started

```bash
pnpm install
cp .env.example .env.local
pnpm emulators   # terminal 1 — Auth + Firestore
pnpm seed        # terminal 2 — create the shared family account in emulators
pnpm dev         # terminal 3 — Vite app
```

Open [http://localhost:5173](http://localhost:5173).

### Shared login

There is **one** family account (no public registration):

| Field | Value |
|---|---|
| Username | `user` |
| Password | `kopps-family` |

Firebase Auth still uses email under the hood (`user@kopps.family`) because Firebase requires it. The app only shows username + password.

### Environment variables

Copy `.env.example` to `.env.local` for local development. For production builds, use a matching `.env.production` (gitignored) with the same `VITE_FIREBASE_*` keys and `VITE_USE_FIREBASE_EMULATORS=false`.

| Variable | Purpose |
|---|---|
| `VITE_FIREBASE_*` | Firebase web app configuration |
| `VITE_USE_FIREBASE_EMULATORS` | When `true`, Auth and Firestore use local emulators |

Firebase web config values may be public. Never commit service-account credentials.

## Scripts

| Command | Description |
|---|---|
| `pnpm dev` | Start the Vite development server |
| `pnpm build` | Typecheck and build for production |
| `pnpm preview` | Preview the production build |
| `pnpm lint` | Run ESLint |
| `pnpm typecheck` | Run TypeScript project references check |
| `pnpm test` | Run unit/component tests with Vitest |
| `pnpm test:watch` | Run Vitest in watch mode |
| `pnpm test:rules` | Run Firestore Security Rules tests against emulators |
| `pnpm test:e2e` | Run Playwright critical paths with Auth+Firestore emulators |
| `pnpm format` | Format sources with Prettier |
| `pnpm emulators` | Start Firebase Auth + Firestore emulators |
| `pnpm seed` | Create the shared `user` / `kopps-family` account in running emulators |

## Firebase emulators

```bash
pnpm emulators
```

Default emulator ports:

| Service | Port |
|---|---|
| Emulator UI | 4000 |
| Firestore | 8080 |
| Auth | 9099 |
| Hosting | 5000 |

With `VITE_USE_FIREBASE_EMULATORS=true` in `.env.local`, the app connects to Auth and Firestore emulators.

## Account management (MVP)

There is no public registration. The app uses **one shared family login**:

- Username: `user`
- Password: `kopps-family`

### Local emulators

With Auth + Firestore emulators running:

```bash
pnpm seed
```

That creates Firebase user `user@kopps.family` / `kopps-family` and a matching active admin `members/{uid}` document.

### Production Firebase

1. Create email/password user `user@kopps.family` with password `kopps-family` in Firebase Authentication.
2. Create `members/{uid}` with `displayName: "Kopps family"`, `email: "user@kopps.family"`, `role: "admin"`, `active: true`, and timestamps.
3. Sign in through the app with username `user` and password `kopps-family`.

### Deactivate access

1. Set `active: false` on the member document, and/or disable the Auth user in Firebase Console.
2. The shared login can no longer use the calendar.

### Admin JSON export

Signed-in administrators see **Export data** in the header. It downloads a dated file:

`sallys-sunshine-export-YYYY-MM-DD.json`

containing members and events (including notes and coverage history). Confirm before download. Non-admins never see the control.

### Manual recovery (MVP)

1. Keep periodic JSON exports after major calendar changes.
2. To restore, use the Firebase Console or a one-off admin script to write documents back into `members` and `events` from the export file.
3. Preserve Auth UIDs when re-creating member documents so responsibility and coverage history stay aligned.
4. Re-deploy rules and indexes from this repository if production rules drift:

```bash
pnpm build
firebase deploy --only hosting,firestore:rules,firestore:indexes
```

## Production deploy readiness

Repository includes:

- `firebase.json` — Hosting (`dist`), Firestore rules, indexes, emulator ports
- `firebase/firestore.rules` — auth + active member + event/coverage rules
- `firebase/firestore.indexes.json` — member and event query indexes
- Vite production build via `pnpm build`

Deploy requires a configured Firebase project and `firebase login`. This environment may not have production credentials; do not invent a deploy.

## Project layout

```text
src/
├── app/           # Shell, providers, routing, auth gate
├── config/        # Calendar constants, family attendee roster
├── features/
│   ├── admin/     # Admin JSON export
│   ├── auth/      # Sign-in, session, access denied
│   ├── calendar/  # Week / day / list views, event cards
│   ├── coverage/  # Substitute requests, claims, banner
│   ├── events/    # Model, form, repository, details
│   └── members/   # Member model and active-member hook
├── shared/        # Reusable UI, dates, Firebase client, styles
└── test/          # Vitest setup
firebase/          # Rules, indexes, emulator data, rules tests
e2e/               # Playwright critical-path tests
scripts/           # Emulator seed script
tooling/           # ESLint, Playwright, Vitest rules, TS project configs
docs/              # Historical product plan
```

### Where to change what

| Task | Start here |
|---|---|
| Calendar layout / navigation | `src/features/calendar/` |
| Create / edit / cancel events | `src/features/events/` |
| Substitute request or claim | `src/features/coverage/` |
| Family attendee names | `src/config/family-members.txt` |
| Design tokens / shared UI | `src/shared/` |
| Security rules | `firebase/firestore.rules` |

## Implementation status

The MVP described in `docs/PLAN.md` is complete:

- Shared calendar (desktop week / mobile day / list), 24-hour timeline, zones, navigation
- Event CRUD, appointments, notes (details always; cards when space allows), soft cancel, duplicate, copy-to-next-Sunday
- Coverage request/claim with first-claim-wins transactions and Security Rules
- Admin JSON export and account/recovery documentation

## License

Private family project. Not licensed for public redistribution.
