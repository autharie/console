import { useEffect } from 'react'

import { sharedKeys, useOrganisations } from '@/api/shared.api'
import { Logo } from '@/components/mockup/icons'
import { EmptyState } from '@/components/mockup/empty-state'
import { Button } from '@/components/ui/button'
import { Spinner } from '@/components/ui/spinner'
import { signOut } from '@/lib/auth'
import { go, orgPath } from '@/lib/nav'
import { useOpenSheet } from '@/lib/sheet-param'
import { queryClient } from '@/api/query-client'

export function HomePage() {
  const organisations = useOrganisations()
  const openSheet = useOpenSheet()
  const first = organisations.data?.[0]

  useEffect(() => {
    if (first) go(orgPath(first.id), { replace: true })
  }, [first])

  let body
  if (organisations.error) {
    body = (
      <>
        <h1 className='m-0 text-xl font-medium'>Could not load your organisations</h1>
        <p role='alert' className='m-0 text-[13.5px] text-er'>
          {organisations.error.message}
        </p>
        <Button
          variant='pri'
          size='wide'
          onClick={() => void queryClient.invalidateQueries({ queryKey: sharedKeys.organisations })}
        >
          Try again
        </Button>
      </>
    )
  } else if (organisations.data && !first) {
    body = (
      <>
        <h1 className='m-0 text-xl font-medium'>Welcome to Autharie</h1>
        <EmptyState>You do not belong to any organisation yet.</EmptyState>
        <Button variant='pri' size='wide' onClick={() => openSheet('neworg')}>
          Create organisation
        </Button>
      </>
    )
  } else {
    body = <Spinner className='size-5' />
  }

  return (
    <div className='grid min-h-full place-items-center bg-surface px-4 py-6'>
      <div className='grid w-[min(420px,100%)] animate-page-in justify-items-center gap-3 rounded-2xl border border-border bg-background px-7 py-8 text-center'>
        <span className='flex size-10 text-brand [&_svg]:size-10'>
          <Logo />
        </span>
        {body}
        <Button variant='ghost' onClick={() => void signOut()}>
          Sign out
        </Button>
      </div>
    </div>
  )
}
