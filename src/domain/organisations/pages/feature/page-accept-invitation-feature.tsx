import { useNavigate, useRouterState } from '@tanstack/react-router'
import { ORGANISATION_NAME, organisationPath } from '@/data/ids'
import { PageAcceptInvitation, type AcceptOutcome } from '../ui/page-accept-invitation'

function outcomeFrom(search: string): AcceptOutcome {
  const wanted = new URLSearchParams(search).get('outcome')
  if (wanted === 'refused') {
    return { kind: 'refused', reason: 'This invitation was revoked by the person who sent it.' }
  }
  if (wanted === 'no-token') return { kind: 'no-token' }
  if (wanted === 'working') return { kind: 'working' }

  return { kind: 'joined', organisation: ORGANISATION_NAME }
}

export default function PageAcceptInvitationFeature() {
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
