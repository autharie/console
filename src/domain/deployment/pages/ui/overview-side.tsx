import type { ReactNode } from 'react'

import {
  Box,
  CopyButton,
  Icon,
  Meters,
  RowList,
  Tag,
  Timeline,
  type MeterItem,
  type TimelineItem,
} from '@/components/mockup'

import { Button } from '@/components/ui/button'

import { FerrisKeyMark } from './ferriskey-mark'

type InstanceBoxProps = {
  host: string
  issuer: string
  version: string
  offer: string
  offerSpec: string
  runsOn: string
  created: string
  latest: string | null
  egressIp?: string | null
  onCopied: () => void
}

export function InstanceBox({
  host,
  issuer,
  version,
  offer,
  offerSpec,
  runsOn,
  created,
  latest,
  egressIp,
  onCopied,
}: InstanceBoxProps) {
  return (
    <Box title='Instance'>
      <RowList
        rows={[
          {
            label: 'Provider',
            value: (
              <span className='flex items-center'>
                <FerrisKeyMark size={18} />
                FerrisKey
              </span>
            ),
          },
          { label: 'Endpoint', value: <CopyButton value={host} strong onCopied={onCopied} /> },
          ...(egressIp
            ? [
                {
                  label: 'Egress IP',
                  value: <CopyButton value={egressIp} strong onCopied={onCopied} />,
                },
              ]
            : []),
          {
            label: 'Issuer',
            value: (
              <CopyButton
                value={issuer}
                label={issuer.replace('https://', '')}
                strong
                onCopied={onCopied}
              />
            ),
          },
          {
            label: 'Version',
            value: (
              <>
                <span className='font-mono'>{version}</span>{' '}
                {latest ? <Tag tone='br'>{latest} available</Tag> : null}
              </>
            ),
          },
          {
            label: 'Offer',
            value: (
              <>
                {offer}
                <span className='block text-[12.5px]/[18px] text-subtle'>{offerSpec}</span>
              </>
            ),
          },
          {
            label: 'Runs on',
            value: <span className='font-mono'>{runsOn}</span>,
          },
          { label: 'Created', value: created },
        ]}
      />
    </Box>
  )
}

export function QuotasBox({ items, link }: { items: MeterItem[]; link: ReactNode }) {
  return (
    <Box title='Quotas' actions={link}>
      <Meters items={items} />
    </Box>
  )
}

export function ActivityBox({ items, link }: { items: TimelineItem[]; link: ReactNode }) {
  return (
    <Box title='Activity' actions={link}>
      <Timeline items={items} />
    </Box>
  )
}

export type AdminAccountState = 'waiting' | 'stopped' | 'checking' | 'missing' | 'held' | 'failed'

type AdminAccountBoxProps = {
  state: AdminAccountState
  email: string
  consoleUrl: string
  issuing: boolean
  failure?: ReactNode
  onCreate: () => void
  onReset: () => void
  onRetry: () => void
}

const NOTE = 'text-13 text-muted-foreground'

function AdminAccountBody({
  state,
  email,
  issuing,
  failure,
  onCreate,
  onReset,
  onRetry,
}: Omit<AdminAccountBoxProps, 'consoleUrl'>) {
  switch (state) {
    case 'waiting':
      return <p className={NOTE}>Available as soon as the deployment is ready.</p>
    case 'stopped':
      return <p className={NOTE}>Resume the deployment to manage your admin account.</p>
    case 'checking':
      return <p className={NOTE}>Looking for your account on this deployment…</p>
    case 'failed':
      return (
        <>
          <p className={NOTE}>{failure}</p>
          <div className='mt-3 flex flex-wrap gap-2'>
            <Button onClick={onRetry}>Try again</Button>
            {email ? (
              <Button onClick={onCreate} disabled={issuing}>
                <Icon name='user' />
                {issuing ? 'Issuing…' : 'Create or reset my account'}
              </Button>
            ) : null}
          </div>
        </>
      )
    case 'missing':
      return (
        <>
          <p className={NOTE}>
            You have no account on this deployment&apos;s admin console yet. It is created for{' '}
            <span className='font-medium text-foreground'>{email}</span>.
          </p>
          <div className='mt-3 flex flex-wrap gap-2'>
            <Button variant='pri' onClick={onCreate} disabled={issuing}>
              <Icon name='user' />
              {issuing ? 'Creating…' : 'Create my admin account'}
            </Button>
          </div>
        </>
      )
    case 'held':
      return (
        <>
          <p className={NOTE}>
            You sign in as <span className='font-medium text-foreground'>{email}</span>.
          </p>
          <div className='mt-3 flex flex-wrap gap-2'>
            <Button onClick={onReset} disabled={issuing}>
              <Icon name='key' />
              {issuing ? 'Resetting…' : 'Reset my password'}
            </Button>
          </div>
        </>
      )
  }
}

export function AdminAccountBox({ consoleUrl, ...body }: AdminAccountBoxProps) {
  const link =
    consoleUrl && body.state === 'held' ? (
      <a
        href={consoleUrl}
        target='_blank'
        rel='noreferrer'
        className='inline-flex items-center gap-1 text-[13px] text-muted-foreground hover:text-brand'
      >
        Open <Icon name='ext' />
      </a>
    ) : null
  return (
    <Box title='Admin account' actions={link} pad>
      <AdminAccountBody {...body} />
    </Box>
  )
}
