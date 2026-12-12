import type { ReactNode } from 'react'

import { Callout } from '@/components/mockup'
import type { ProvisioningNotice } from '@/domain/deployment/adapters/provisioning'
import { Button } from '@/components/ui/button'

type OverviewViewProps = {
  header: ReactNode
  notice: ProvisioningNotice | null
  nextVersion: string | null
  maintenance: string
  onUpgrade: () => void
  traffic: ReactNode
  availability: ReactNode
  side: ReactNode
}

export function OverviewView({
  header,
  notice,
  nextVersion,
  maintenance,
  onUpgrade,
  traffic,
  availability,
  side,
}: OverviewViewProps) {
  return (
    <>
      {header}
      {notice ? (
        <Callout
          tone={notice.tone === 'failed' ? 'er' : 'in'}
          icon={notice.tone === 'failed' ? 'alert' : 'info'}
          className='mb-6'
        >
          <b className='font-medium'>{notice.title}</b>
          {notice.detail ? <span className='text-muted-foreground'> {notice.detail}</span> : null}
        </Callout>
      ) : null}
      {nextVersion ? (
        <Callout tone='in' icon='info' className='mb-6'>
          <div className='flex flex-wrap items-center gap-3'>
            <div className='min-w-0 flex-1'>
              <b className='font-medium'>FerrisKey {nextVersion} is available.</b>{' '}
              <span className='text-muted-foreground'>
                Installed automatically in the next maintenance window, {maintenance}.
              </span>
            </div>
            <Button size='sm' onClick={onUpgrade}>
              Upgrade now
            </Button>
          </div>
        </Callout>
      ) : null}
      <div className='grid grid-cols-[minmax(0,1fr)_360px] gap-6 max-[1100px]:grid-cols-1'>
        <div className='grid content-start gap-6'>
          {traffic}
          {availability}
        </div>
        <div className='grid content-start gap-6'>{side}</div>
      </div>
    </>
  )
}
