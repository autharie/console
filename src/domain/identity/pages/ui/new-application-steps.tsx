import { Terminal } from 'lucide-react'
import { useState, type ReactNode } from 'react'

import { Callout, Icon, PageHeader, Tag } from '@/components/mockup'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Spinner } from '@/components/ui/spinner'
import { cn } from '@/lib/utils'

import {
  KIND_CARDS,
  MAX_CLIENT_ID,
  kindTitle,
  originValidator,
  primaryLabel,
  redirectValidator,
  stepperItems,
  type FlowStep,
  type KindCard,
} from '../../adapters/application-flow'
import type { ApplicationKind } from '../../adapters/application-form'
import { TECH_LOGOS, type TechLogo } from '../../data/tech-logos'
import { ListInput } from './list-input'

export function Stepper({ kind, step }: { kind: ApplicationKind; step: FlowStep }) {
  const items = stepperItems(kind, step)
  return (
    <ol aria-label='Steps' className='m-0 mb-6 flex list-none items-center gap-3.5 p-0'>
      {items.map((item, index) => (
        <li
          key={item.label}
          aria-current={item.status === 'current' ? 'step' : undefined}
          className='flex items-center gap-3'
        >
          <span
            className={cn(
              'inline-flex size-6.5 items-center justify-center rounded-full border text-12-5 font-medium',
              item.status === 'current' && 'border-primary bg-primary text-primary-foreground',
              item.status === 'done' && 'border-brand-container bg-brand-soft text-brand',
              item.status === 'todo' && 'border-border-strong text-subtle'
            )}
          >
            {item.status === 'done' ? <Icon name='check' className='size-3.5' /> : index + 1}
          </span>
          <span
            className={cn(
              'text-13',
              item.status === 'current' ? 'font-medium' : 'text-muted-foreground'
            )}
          >
            {item.label}
          </span>
          {index < items.length - 1 ? (
            <span
              aria-hidden='true'
              className={cn(
                'ml-1.5 h-px w-16',
                item.status === 'done' ? 'bg-brand' : 'bg-border-strong'
              )}
            />
          ) : null}
        </li>
      ))}
    </ol>
  )
}

export function LogoMark({
  logo,
  colored,
  size = 22,
}: {
  logo: TechLogo
  colored: boolean
  size?: number
}) {
  const idle = 'currentColor'
  return (
    <svg
      viewBox={logo.viewBox ?? '0 0 24 24'}
      width={size}
      height={size}
      role='img'
      aria-label={logo.name}
      className={colored ? 'text-foreground' : 'text-subtle'}
    >
      {logo.layers ? (
        logo.layers.map((layer) => (
          <path key={layer.path} d={layer.path} fill={colored ? layer.fill : idle} />
        ))
      ) : (
        <path d={logo.path} fill={colored ? logo.color : idle} />
      )}
    </svg>
  )
}

export function LogoShelf({ card, on }: { card: KindCard; on: boolean }) {
  return (
    <span
      className={cn(
        'mt-auto flex flex-wrap items-center gap-3.5 rounded-lg px-3 py-2.5',
        on ? 'bg-background' : 'bg-muted'
      )}
    >
      {card.logos.map((id) => (
        <LogoMark key={id} logo={TECH_LOGOS[id]} colored={on} />
      ))}
      {card.glyphs.map((glyph) => (
        <Terminal
          key={glyph}
          width={22}
          height={22}
          strokeWidth={1.75}
          role='img'
          aria-label='CLI'
          className={on ? 'text-foreground' : 'text-subtle'}
        />
      ))}
      {card.pills.map((pill) => (
        <Tag key={pill} tone={on ? 'br' : undefined}>
          {pill}
        </Tag>
      ))}
    </span>
  )
}

type ApplicationStepProps = {
  name: string
  nameError?: string
  clientId: string
  clientIdError?: string
  kind: ApplicationKind
  busy: boolean
  onName: (value: string) => void
  onClientId: (value: string) => void
  onKind: (kind: ApplicationKind) => void
  onCancel: () => void
  onNext: () => void
}

export function ApplicationStep({
  name,
  nameError,
  clientId,
  clientIdError,
  kind,
  busy,
  onName,
  onClientId,
  onKind,
  onCancel,
  onNext,
}: ApplicationStepProps) {
  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault()
        onNext()
      }}
    >
      <section className='rounded-xl border border-border bg-background p-7'>
        <div className='mb-7 max-w-[520px]'>
          <label htmlFor='application-name' className='mb-2 block text-13 font-medium'>
            Name
          </label>
          <Input
            id='application-name'
            type='text'
            autoComplete='off'
            maxLength={100}
            placeholder='Patient portal'
            className='h-10'
            value={name}
            aria-invalid={nameError ? true : undefined}
            aria-describedby={nameError ? 'application-name-error' : 'application-name-hint'}
            onChange={(event) => onName(event.target.value)}
          />
          {nameError ? (
            <p id='application-name-error' role='alert' className='mt-2 text-12-5 text-er'>
              {nameError}
            </p>
          ) : (
            <p id='application-name-hint' className='mt-2 text-12-5 text-muted-foreground'>
              Shown on the sign-in page and in your list of applications.
            </p>
          )}
        </div>
        <div className='mb-7 max-w-[520px]'>
          <label htmlFor='application-client-id' className='mb-2 block text-13 font-medium'>
            Client ID
          </label>
          <Input
            id='application-client-id'
            type='text'
            autoComplete='off'
            autoCapitalize='none'
            spellCheck={false}
            maxLength={MAX_CLIENT_ID}
            placeholder='patient-portal'
            className='h-10 font-mono text-[13px]'
            value={clientId}
            aria-invalid={clientIdError ? true : undefined}
            aria-describedby={
              clientIdError ? 'application-client-id-error' : 'application-client-id-hint'
            }
            onChange={(event) => onClientId(event.target.value)}
          />
          {clientIdError ? (
            <p id='application-client-id-error' role='alert' className='mt-2 text-12-5 text-er'>
              {clientIdError}
            </p>
          ) : (
            <p id='application-client-id-hint' className='mt-2 text-12-5 text-muted-foreground'>
              Your apps use it to sign in. It cannot be changed later.
            </p>
          )}
        </div>
        <fieldset className='m-0 min-w-0 border-0 p-0'>
          <legend className='mb-3 p-0 text-13 font-medium'>What are you building?</legend>
          <div className='grid grid-cols-2 gap-4 max-sm:grid-cols-1'>
            {KIND_CARDS.map((card) => {
              const on = card.kind === kind
              return (
                <label
                  key={card.kind}
                  className={cn(
                    'relative flex min-h-44 cursor-pointer flex-col gap-2.5 rounded-xl border-[1.5px] p-4.5 has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-brand',
                    on
                      ? 'border-primary bg-brand-soft ring-4 ring-brand-soft'
                      : 'border-border bg-background hover:border-border-strong'
                  )}
                >
                  <input
                    type='radio'
                    name='application-kind'
                    value={card.kind}
                    checked={on}
                    onChange={() => onKind(card.kind)}
                    className='sr-only'
                  />
                  <span className='flex items-start justify-between gap-3'>
                    <span className='text-[15px] font-medium'>{card.title}</span>
                    <span
                      aria-hidden='true'
                      className={cn(
                        'inline-flex size-5 flex-none items-center justify-center rounded-full border-[1.5px]',
                        on
                          ? 'border-primary bg-primary text-primary-foreground'
                          : 'border-border-strong bg-background'
                      )}
                    >
                      {on ? <Icon name='check' className='size-3' /> : null}
                    </span>
                  </span>
                  <span className='max-w-[340px] text-13 text-muted-foreground'>
                    {card.description}
                  </span>
                  <LogoShelf card={card} on={on} />
                </label>
              )
            })}
          </div>
        </fieldset>
      </section>
      <div className='mt-6 flex items-center justify-between'>
        <Button type='button' variant='ghost' size='lg' onClick={onCancel}>
          Cancel
        </Button>
        <Button
          type='submit'
          variant='pri'
          size='lg'
          disabled={busy}
          aria-busy={busy}
          className='disabled:opacity-80'
        >
          {busy ? <Spinner className='text-current' /> : null}
          {primaryLabel(kind)}
        </Button>
      </div>
    </form>
  )
}

type AccessStepProps = {
  name: string
  clientId: string
  kind: ApplicationKind
  redirects: readonly string[]
  origins: readonly string[]
  busy: boolean
  onRedirects: (entries: string[]) => void
  onOrigins: (entries: string[]) => void
  onBack: () => void
  onCreate: (skip: boolean) => void
}

export function AccessStep({
  name,
  clientId,
  kind,
  redirects,
  origins,
  busy,
  onRedirects,
  onOrigins,
  onBack,
  onCreate,
}: AccessStepProps) {
  const [pressed, setPressed] = useState<'skip' | 'create' | null>(null)
  const card = KIND_CARDS.find((c) => c.kind === kind)
  const first = card?.logos[0]
  const logo: TechLogo | null = first ? TECH_LOGOS[first] : null
  return (
    <>
      <section className='overflow-hidden rounded-xl border border-border bg-background'>
        <div className='flex items-center gap-3.5 border-b border-border bg-surface px-7 py-4'>
          {logo ? (
            <svg
              viewBox={logo.viewBox ?? '0 0 24 24'}
              width={22}
              height={22}
              role='img'
              aria-label={logo.name}
            >
              {logo.layers ? (
                logo.layers.map((layer) => (
                  <path key={layer.path} d={layer.path} fill='var(--brand)' />
                ))
              ) : (
                <path d={logo.path} fill='var(--brand)' />
              )}
            </svg>
          ) : null}
          <span className='text-[14.5px] font-medium'>{name.trim()}</span>
          <span className='font-mono text-12-5 text-muted-foreground'>{clientId}</span>
          <span className='text-13 text-muted-foreground'>{kindTitle(kind)}</span>
          <Button type='button' variant='link' className='ml-auto' onClick={onBack}>
            Change
          </Button>
        </div>
        <div className='px-7 pt-7 pb-2'>
          <ListInput
            title='Redirect URIs'
            optional
            addLabel='Add a redirect URI'
            placeholder={
              kind === 'native' ? 'com.example.app://oauth' : 'https://app.example.com/callback'
            }
            description='Where users land after they sign in. Use a full URL. Plain http is only accepted for localhost.'
            entries={redirects}
            onChange={onRedirects}
            validate={redirectValidator(kind)}
          />
        </div>
        <div className='mx-7 mt-5 border-t border-border' />
        <div className='px-7 pt-6 pb-7'>
          <ListInput
            title='Web origins'
            optional
            addLabel='Add a web origin'
            placeholder='https://app.example.com'
            description='Websites allowed to call the token endpoint from a browser. An origin is a scheme and a host, nothing after.'
            entries={origins}
            onChange={onOrigins}
            validate={originValidator}
          />
        </div>
      </section>
      <Callout tone='in' icon='info' className='mt-4'>
        No redirect URI yet? The application is created anyway, but nobody can sign in to it until
        you add one from its page.
      </Callout>
      <div className='mt-6 flex items-center justify-between'>
        <Button type='button' variant='ghost' size='lg' onClick={onBack}>
          Back
        </Button>
        <span className='inline-flex items-center gap-2'>
          <Button
            type='button'
            variant='ghost'
            size='lg'
            disabled={busy}
            aria-busy={busy && pressed === 'skip'}
            onClick={() => {
              setPressed('skip')
              onCreate(true)
            }}
          >
            {busy && pressed === 'skip' ? <Spinner /> : null}
            Skip for now
          </Button>
          <Button
            type='button'
            variant='pri'
            size='lg'
            disabled={busy}
            aria-busy={busy && pressed === 'create'}
            className='disabled:opacity-80'
            onClick={() => {
              setPressed('create')
              onCreate(false)
            }}
          >
            {busy && pressed === 'create' ? <Spinner className='text-current' /> : null}
            Create application
          </Button>
        </span>
      </div>
    </>
  )
}

export function NewApplicationHeader({
  step,
  onBack,
}: {
  step: FlowStep
  onBack: () => void
}): ReactNode {
  return (
    <>
      <Button type='button' variant='link' className='text-muted-foreground' onClick={onBack}>
        <Icon name='back' className='size-4' />
        Applications
      </Button>
      <div className='mt-3.5'>
        <PageHeader
          title='New application'
          description={
            step === 'access'
              ? 'Tell it where users may come back to after signing in. You can skip this and add it later.'
              : 'Pick how it signs in, then give it a name. You can rename it later.'
          }
        />
      </div>
    </>
  )
}
