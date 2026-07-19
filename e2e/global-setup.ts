import { seedEmulators } from './seed'

export default async function globalSetup() {
  // Emulators are started by `pnpm test:e2e` via firebase emulators:exec
  await seedEmulators()
}
