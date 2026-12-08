import { useState, type ReactNode } from 'react'

import { Callout, Icon, Tag } from '@/components/mockup'
import { Button } from '@/components/ui/button'

import { KIND_CARDS, maskSecret } from '../../adapters/application-flow'
import type { ApplicationKind } from '../../adapters/application-form'
import { applicationSnippet, discoveryUrl } from '../../adapters/application-snippet'
import { TECH_LOGOS } from '../../data/tech-logos'
import { CodeBlock } from './form'
import { LogoMark } from './new-application-steps'

type FieldRowProps = {
  label: string
  value: string
  helper: string
  tag?: ReactNode
  actions: ReactNode
  valueClassName?: string
  bordered?: boolean
}

function FieldRow({ label, value, helper, tag, actions, valueClassName, bordered }: FieldRowProps) {
  return (
    <div
      className={`grid grid-cols-1 gap-x-4 gap-y-1.5 px-5 py-3 sm:grid-cols-[168px_minmax(0,1fr)_auto] sm:items-center ${bordered ? 'border-b border-border' : ''}`}
    >
      <div className='min-w-0'>
        <div className='flex items-center gap-2'>
          <span className='text-13 font-medium'>{label}</span>
          {tag}
        </div>
        <p className='text-12-5 leading-4 text-muted-foreground'>{helper}</p>
      </div>
      <code
        className={`min-w-0 truncate rounded-lg bg-muted px-3 py-2 font-mono text-[13px] ${valueClassName ?? ''}`}
      >
        {value}
      </code>
      <div className='flex items-center gap-2'>{actions}</div>
    </div>
  )
}

function CopyAction({
  label,
  value,
  onCopied,
}: {
  label: string
  value: string
  onCopied: () => void
}) {
  return (
    <Button
      type='button'
      aria-label={`Copy ${label}`}
      onClick={() => {
        void navigator.clipboard?.writeText(value)
        onCopied()
      }}
    >
      <Icon name='copy' className='size-3.5' />
      Copy
    </Button>
  )
}

function UsageSnippet({
  kind,
  issuer,
  clientId,
  redirectUri,
  onCopied,
}: {
  kind: ApplicationKind
  issuer: string
  clientId: string
  redirectUri?: string
  onCopied: () => void
}) {
  const { caption, code } = applicationSnippet({ kind, issuer, clientId, redirectUri })
  return (
    <section aria-labelledby='use-it-title' className='mt-5'>
      <div className='mb-2 flex flex-wrap items-center justify-between gap-2'>
        <div className='flex flex-wrap items-baseline gap-x-2'>
          <h2 id='use-it-title' className='text-[15px]/6 font-medium'>
            Use it in your app
          </h2>
          <p className='text-12-5 text-muted-foreground'>{caption}</p>
        </div>
        <CopyAction label={`${caption} snippet`} value={code} onCopied={onCopied} />
      </div>
      <div role='region' aria-label={`${caption} code snippet`} tabIndex={0}>
        <CodeBlock>{code}</CodeBlock>
      </div>
    </section>
  )
}

type ResultProps = {
  name: string
  kind: ApplicationKind
  redirectUri?: string
  typeLabel: string
  clientId: string
  clientSecret: string | null
  issuer: string
  noRedirect: boolean
  onCopied: () => void
  onAddRedirect: () => void
  onAnother: () => void
  onOpen: () => void
  onAddUsers: () => void
}

export function ApplicationResult({
  name,
  kind,
  redirectUri,
  typeLabel,
  clientId,
  clientSecret,
  issuer,
  noRedirect,
  onCopied,
  onAddRedirect,
  onAnother,
  onOpen,
  onAddUsers,
}: ResultProps) {
  const [shown, setShown] = useState(false)
  const logoId = KIND_CARDS.find((card) => card.kind === kind)?.logos[0]
  return (
    <div className='mx-auto w-full max-w-[760px] px-4 py-6 sm:py-8'>
      <div className='mb-4 flex items-center gap-3'>
        <span className='inline-flex size-9 flex-none items-center justify-center rounded-full bg-ok-soft text-ok'>
          <Icon name='check' className='size-4.5' />
        </span>
        <div className='min-w-0'>
          <h1 className='text-[22px]/7 font-medium [overflow-wrap:anywhere]'>{name}</h1>
          <p className='flex flex-wrap items-center gap-x-2 text-13 text-muted-foreground'>
            <span>Application created</span>
            <span aria-hidden='true'>·</span>
            {logoId ? <LogoMark logo={TECH_LOGOS[logoId]} colored size={16} /> : null}
            <span>{typeLabel}</span>
          </p>
        </div>
      </div>
      <section className='overflow-hidden rounded-xl border border-border bg-background'>
        <FieldRow
          bordered
          label='Client ID'
          value={clientId}
          helper='Identifies your app. It is public.'
          actions={<CopyAction label='client ID' value={clientId} onCopied={onCopied} />}
        />
        {clientSecret ? (
          <FieldRow
            bordered
            label='Client secret'
            value={maskSecret(clientSecret, shown)}
            valueClassName={shown ? '' : 'tracking-[0.12em]'}
            tag={<Tag tone='wa'>Shown once</Tag>}
            helper="Your app's password. Keep it on your server, never in a browser."
            actions={
              <>
                <Button
                  type='button'
                  aria-pressed={shown}
                  aria-label={shown ? 'Hide client secret' : 'Show client secret'}
                  onClick={() => setShown(!shown)}
                >
                  {shown ? 'Hide' : 'Show'}
                </Button>
                <CopyAction label='client secret' value={clientSecret} onCopied={onCopied} />
              </>
            }
          />
        ) : null}
        <FieldRow
          bordered
          label='Issuer'
          value={issuer}
          helper='The address your app asks to sign users in.'
          actions={<CopyAction label='issuer' value={issuer} onCopied={onCopied} />}
        />
        <FieldRow
          label='OpenID configuration'
          value={discoveryUrl(issuer)}
          helper='Libraries read the rest of the settings from here.'
          actions={
            <CopyAction
              label='OpenID configuration URL'
              value={discoveryUrl(issuer)}
              onCopied={onCopied}
            />
          }
        />
      </section>
      <UsageSnippet
        kind={kind}
        issuer={issuer}
        clientId={clientId}
        redirectUri={redirectUri}
        onCopied={onCopied}
      />
      {clientSecret ? (
        <Callout tone='wa' icon='tri' className='mt-3'>
          Copy the secret before you leave this page. It cannot be shown again and there is no way
          to rotate it yet. If you lose it, delete the application and create a new one.
        </Callout>
      ) : null}
      {noRedirect ? (
        <Callout tone='wa' icon='tri' className='mt-3'>
          Nobody can sign in yet: this application has no redirect URI.{' '}
          <Button
            type='button'
            variant='link'
            className='font-normal text-current underline underline-offset-2 hover:text-current'
            onClick={onAddRedirect}
          >
            Add a redirect URI
          </Button>
        </Callout>
      ) : null}
      <div className='mt-5 flex flex-wrap items-center justify-between gap-3'>
        <p className='flex flex-wrap items-center gap-x-1 text-13 text-muted-foreground'>
          <span>Next, you may want to</span>
          <Button type='button' variant='link' onClick={onAddUsers}>
            add users
          </Button>
          <span>to this realm.</span>
        </p>
        <div className='flex flex-wrap items-center gap-2'>
          <Button type='button' variant='outline' onClick={onAnother}>
            Create another
          </Button>
          <Button type='button' variant='pri' onClick={onOpen}>
            Open application
          </Button>
        </div>
      </div>
    </div>
  )
}
