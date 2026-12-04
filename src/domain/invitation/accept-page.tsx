import { useEffect, useState } from 'react'

import { useAcceptInvitation } from '@/api/organisation.api'
import { isApiError } from '@/api/http'
import { Logo } from '@/components/mockup/icons'
import { toast } from '@/components/mockup/layer'
import { Button } from '@/components/ui/button'
import { go, orgPath } from '@/lib/nav'

import { INCOMPLETE_LINK, acceptFailure, tokenFromHash, type AcceptFailure } from './accept'

const failureOf = (error: unknown): AcceptFailure =>
  isApiError(error)
    ? acceptFailure(error.status, error.message)
    : acceptFailure(0, error instanceof Error ? error.message : 'Request failed')

export function AcceptInvitationPage() {
  const [token] = useState(() => tokenFromHash(window.location.hash))
  const accept = useAcceptInvitation()

  useEffect(() => {
    if (!window.location.hash) return
    window.history.replaceState(
      window.history.state,
      '',
      `${window.location.pathname}${window.location.search}`
    )
  }, [])

  const failure = token ? (accept.error ? failureOf(accept.error) : null) : INCOMPLETE_LINK

  const submit = () => {
    if (!token || accept.isPending) return
    accept.mutate(token, {
      onSuccess: (member) => {
        toast('Invitation accepted')
        go(orgPath(member.organisation_id), { replace: true })
      },
    })
  }

  return (
    <div className='grid min-h-full place-items-center bg-surface px-4 py-6'>
      <div className='grid w-[min(380px,100%)] animate-page-in justify-items-center gap-3 rounded-2xl border border-border bg-background px-7 py-8 text-center'>
        <span className='flex size-10 text-brand [&_svg]:size-10'>
          <Logo />
        </span>
        {failure ? (
          <div role='alert' className='grid gap-1'>
            <h1 className='m-0 text-xl font-medium'>{failure.title}</h1>
            <p className='m-0 text-[13.5px] text-er'>{failure.message}</p>
          </div>
        ) : (
          <>
            <h1 className='m-0 text-xl font-medium'>You have been invited</h1>
            <p className='m-0 text-[13.5px] text-muted-foreground'>
              Accept the invitation to join the organisation.
            </p>
          </>
        )}
        {token && (
          <Button variant='pri' size='wide' disabled={accept.isPending} onClick={submit}>
            {accept.isPending ? 'Accepting…' : 'Accept invitation'}
          </Button>
        )}
      </div>
    </div>
  )
}
