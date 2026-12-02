import { useNavigate, useRouterState } from '@tanstack/react-router'
import {
  PageAcceptInvitation,
  type AcceptOutcome,
} from '@/domain/organisations/pages/ui/page-accept-invitation'
import { ORGANISATION_NAME, organisationPath } from '@/data/ids'

/** `?outcome=` picks the state to look at: joined (default), refused, no-token or working. */
function outcomeFrom(search: string): AcceptOutcome {
  const wanted = new URLSearchParams(search).get('outcome')
  if (wanted === 'refused') {
    return { kind: 'refused', reason: 'This invitation was revoked by the person who sent it.' }
  }
  if (wanted === 'no-token') return { kind: 'no-token' }
  if (wanted === 'working') return { kind: 'working' }

  return { kind: 'joined', organisation: ORGANISATION_NAME }
}

export function AcceptInvitationPage() {
  const navigate = useNavigate()
  const search = useRouterState({ select: (state) => state.location.searchStr })

  return (
    <PageAcceptInvitation
      outcome={outcomeFrom(search)}
      onOpen={() => void navigate({ to: organisationPath() })}
      onGoHome={() => void navigate({ to: '/' })}
    />
  )
}
