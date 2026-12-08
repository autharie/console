import { useState, type ReactNode } from 'react'

import { Callout, Icon, Tag } from '@/components/mockup'
import { Button } from '@/components/ui/button'

import { maskSecret } from '../../adapters/application-flow'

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
    <div className={bordered ? 'border-b border-border px-6 py-5' : 'px-6 py-5'}>
      <div className='mb-2 flex items-center justify-between'>
        <span className='text-13 font-medium'>{label}</span>
        {tag}
      </div>
      <div className='flex items-center gap-2.5'>
        <code
          className={`min-w-0 flex-1 truncate rounded-lg bg-muted px-3 py-2.5 font-mono text-[13.5px] ${valueClassName ?? ''}`}
        >
          {value}
        </code>
        {actions}
      </div>
      <p className='mt-2 text-12-5 text-muted-foreground'>{helper}</p>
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

type ResultProps = {
  name: string
  typeLabel: string
  clientId: string
  clientSecret: string | null
  issuer: string
  noRedirect: boolean
  onCopied: () => void
  onAddRedirect: () => void
  onAnother: () => void
  onOpen: () => void
}

export function ApplicationResult({
  name,
  typeLabel,
  clientId,
  clientSecret,
  issuer,
  noRedirect,
  onCopied,
  onAddRedirect,
  onAnother,
  onOpen,
}: ResultProps) {
  const [shown, setShown] = useState(false)
  return (
    <div className='mx-auto max-w-[760px] pt-6'>
      <div className='mb-7 flex items-center gap-4'>
        <span className='inline-flex size-11 flex-none items-center justify-center rounded-full bg-ok-soft text-ok'>
          <Icon name='check' className='size-5.5' />
        </span>
        <div>
          <h1 className='text-[26px]/7 font-medium'>Application created</h1>
          <p className='mt-1 text-[14.5px] text-muted-foreground'>
            <span className='font-medium text-foreground'>{name}</span> · {typeLabel}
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
          label='Issuer'
          value={issuer}
          helper='The address your app asks to sign users in.'
          actions={<CopyAction label='issuer' value={issuer} onCopied={onCopied} />}
        />
      </section>
      {clientSecret ? (
        <Callout tone='wa' icon='tri' className='mt-4'>
          Copy the secret before you leave this page. It cannot be shown again and there is no way
          to rotate it yet. If you lose it, delete the application and create a new one.
        </Callout>
      ) : null}
      {noRedirect ? (
        <Callout tone='in' icon='info' className='mt-4'>
          Nobody can sign in yet: this application has no redirect URI.{' '}
          <Button type='button' variant='link' className='font-semibold' onClick={onAddRedirect}>
            Add a redirect URI
          </Button>
        </Callout>
      ) : null}
      <div className='mt-8 flex items-center justify-between'>
        <Button type='button' variant='ghost' size='lg' onClick={onAnother}>
          Create another
        </Button>
        <Button type='button' variant='pri' size='lg' onClick={onOpen}>
          Open application
        </Button>
      </div>
    </div>
  )
}
