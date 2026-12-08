import { Card } from './detail-fields'
import { CopyAction, CredentialRow } from './credential-row'
import { Quickstart, type QuickstartLanguage } from './application-quickstart'

import {
  applicationType,
  clientTypeLabel,
  formatDay,
  protocolLabel,
} from '../../adapters/application'
import { discoveryUrl } from '../../adapters/application-snippet'
import type { ApplicationDetail } from '../../adapters/iam-result'

type OverviewProps = {
  detail: ApplicationDetail
  issuer: string
  language: QuickstartLanguage
  onLanguage: (language: QuickstartLanguage) => void
  onCopied: () => void
}

export function ApplicationOverview({
  detail,
  issuer,
  language,
  onLanguage,
  onCopied,
}: OverviewProps) {
  const summary: ReadonlyArray<readonly [string, string]> = [
    ['Type', applicationType(detail)],
    ['Protocol', protocolLabel(detail.protocol)],
    ['Client type', clientTypeLabel(detail.clientType)],
    ['Redirect URIs', String(detail.redirectUris.length)],
    ['Created', formatDay(detail.createdAt)],
    ['Updated', formatDay(detail.updatedAt)],
  ]
  return (
    <div className='grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_300px]'>
      <div className='flex min-w-0 flex-col gap-5'>
        <section
          aria-label='Connection details'
          className='overflow-hidden rounded-xl border border-border bg-background'
        >
          <CredentialRow
            bordered
            label='Client ID'
            value={detail.clientId}
            helper='Identifies your app. It is public.'
            actions={<CopyAction label='client ID' value={detail.clientId} onCopied={onCopied} />}
          />
          <CredentialRow
            bordered
            label='Issuer'
            value={issuer}
            helper='The address your app asks to sign users in.'
            actions={<CopyAction label='issuer' value={issuer} onCopied={onCopied} />}
          />
          <CredentialRow
            label='OpenID configuration'
            value={discoveryUrl(issuer)}
            helper='Libraries read the rest from here.'
            actions={
              <CopyAction
                label='OpenID configuration URL'
                value={discoveryUrl(issuer)}
                onCopied={onCopied}
              />
            }
          />
        </section>
        <Quickstart
          issuer={issuer}
          clientId={detail.clientId}
          language={language}
          onLanguage={onLanguage}
          onCopied={onCopied}
        />
      </div>
      <Card label='Summary' className='px-5 py-2'>
        <dl className='m-0'>
          {summary.map(([label, value]) => (
            <div
              key={label}
              className='flex justify-between gap-3 border-b border-border py-3 last:border-b-0'
            >
              <dt className='text-12-5 text-muted-foreground'>{label}</dt>
              <dd className='m-0 text-right text-13 font-medium [overflow-wrap:anywhere]'>
                {value}
              </dd>
            </div>
          ))}
        </dl>
      </Card>
    </div>
  )
}
