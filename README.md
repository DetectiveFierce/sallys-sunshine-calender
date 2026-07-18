# Sally's Sunshine Calendar

A private, shared family calendar for coordinating visits, outings, appointments, Sunday dinner, cleanup, and other household events.

This repository follows `PLAN.md` for the implementation roadmap and `AGENTS.md` for coding conventions.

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
pnpm dev
```

Open [http://localhost:5173](http://localhost:5173).

### Environment variables

Copy `.env.example` to `.env.local` and set Firebase web config values.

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
| `pnpm test:e2e` | Run Playwright end-to-end tests |
| `pnpm format` | Format sources with Prettier |
| `pnpm emulators` | Start Firebase Auth + Firestore emulators |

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

### Creating family accounts (MVP)

For the first release, create accounts manually:

1. Create an email/password user in Firebase Authentication (or the Auth emulator).
2. Create a matching `members/{uid}` document with `displayName`, `email`, `role` (`admin` or `member`), `active`, `createdAt`, and `updatedAt`.
3. Sign in through the app. Inactive or missing member profiles are blocked before the calendar loads.

## Project layout

```text
src/
├── app/           # Shell, providers, routing
├── config/        # Calendar configuration constants
├── features/      # auth, calendar, coverage, events, members
├── shared/        # components, dates, firebase, styles
└── test/          # Test setup
firebase/          # Rules, indexes, emulator data
e2e/               # Playwright tests
```

## Implementation status

- **Phase 0** — Repository and tooling: complete
- **Phase 1** — Design foundation and application shell: complete
- **Phase 2** — Authentication and members: complete
- **Phase 3+** — Calendar, events, coverage: not started

See `PLAN.md` for the full roadmap.

## License

Private family project. Not licensed for public redistribution.
