import { Button } from '@/shared/components'
import { useAuth } from './useAuth'

export function SignOutButton() {
  const { signOut, member } = useAuth()

  return (
    <Button
      type="button"
      variant="ghost"
      onClick={() => void signOut()}
      aria-label={member ? `Sign out ${member.displayName}` : 'Sign out'}
    >
      Sign out
    </Button>
  )
}
