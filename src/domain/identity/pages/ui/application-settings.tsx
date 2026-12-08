import { useId, type ReactNode } from 'react'

import { Tag } from '@/components/mockup'
import { Button } from '@/components/ui/button'

import type { ApplicationDraft, DraftErrors } from '../../adapters/application-draft'
import {
  applicationTypeMeta,
  settingsVisibility,
  type ApplicationType,
} from '../../adapters/application-type'
import { CopyAction } from './credential-row'
import { Card, LabeledInput } from './detail-fields'
import { SwitchRow } from './form'

type SettingsProps = {
  type: ApplicationType
  clientId: string
  draft: ApplicationDraft
  errors: DraftErrors
  deleting: boolean
  onChange: (patch: Partial<ApplicationDraft>) => void
  onCopied: () => void
  onDelete: () => void
}

function ClientIdRow({ clientId, onCopied }: { clientId: string; onCopied: () => void }) {
  const id = useId()
  return (
    <div>
      <span id={id} className='mb-1.5 block text-13 font-medium'>
        Client ID
      </span>
      <div className='flex items-center gap-2'>
        <code
          aria-labelledby={id}
          className='min-w-0 flex-1 truncate rounded-lg bg-muted px-3 py-2 font-mono text-[13px]'
        >
          {clientId}
        </code>
        <CopyAction label='client ID' value={clientId} onCopied={onCopied} />
      </div>
      <p className='mt-1.5 text-12-5 text-muted-foreground'>
        It cannot be changed: your apps use it.
      </p>
    </div>
  )
}

function SwitchCard({ title, children }: { title: string; children: ReactNode }) {
  const id = useId()
  return (
    <section aria-labelledby={id} className='rounded-xl border border-border bg-background pt-4'>
      <h2 id={id} className='px-5 text-[15px] font-medium'>
        {title}
      </h2>
      <div className='px-1'>{children}</div>
    </section>
  )
}

const LIFETIMES = [
  ['accessTokenMinutes', 'Access token'],
  ['refreshTokenMinutes', 'Refresh token'],
  ['idTokenMinutes', 'ID token'],
  ['temporaryTokenMinutes', 'Login session (temporary)'],
] as const

export function ApplicationSettings({
  type,
  clientId,
  draft,
  errors,
  deleting,
  onChange,
  onCopied,
  onDelete,
}: SettingsProps) {
  const meta = applicationTypeMeta(type)
  const show = settingsVisibility(type)
  const pkceSub = meta.holdsSecret
    ? 'Refuses a sign-in that carries no S256 code challenge (RFC 7636). The plain method is refused too.'
    : 'Refuses a sign-in that carries no S256 code challenge (RFC 7636). Strongly recommended: this application ships to your users, so it cannot keep a secret.'
  return (
    <div className='flex flex-col gap-5'>
      <Card title='General'>
        <div className='grid max-w-[760px] gap-4 sm:grid-cols-2'>
          <LabeledInput
            label='Name'
            value={draft.name}
            error={errors.name}
            onChange={(name) => onChange({ name })}
          />
        </div>
        <div className='mt-4 max-w-[760px]'>
          <ClientIdRow clientId={clientId} onCopied={onCopied} />
        </div>
        <div className='mt-4 max-w-[760px]'>
          <span className='mb-1.5 block text-13 font-medium'>Type</span>
          <div className='flex flex-wrap items-center gap-2'>
            <Tag>{meta.label}</Tag>
            <span className='font-mono text-xs text-muted-foreground'>{meta.flow}</span>
          </div>
          <p className='mt-1.5 text-12-5 text-muted-foreground'>
            Set when the application was created. It cannot be changed.
          </p>
        </div>
      </Card>
      <SwitchCard title='Status'>
        <SwitchRow
          label='Enabled'
          sub='A disabled application refuses every sign-in and token request.'
          checked={draft.enabled}
          onChange={(enabled) => onChange({ enabled })}
        />
      </SwitchCard>
      <SwitchCard title='Sign-in rules'>
        {show.requirePkce ? (
          <SwitchRow
            label='Require PKCE'
            sub={pkceSub}
            checked={draft.requirePkce}
            onChange={(requirePkce) => onChange({ requirePkce })}
          />
        ) : null}
        {show.consent ? (
          <SwitchRow
            label='Require consent'
            sub='Ask users to approve what the application can read.'
            checked={draft.consentRequired}
            onChange={(consentRequired) => onChange({ consentRequired })}
          />
        ) : null}
        <SwitchRow
          label='Password grant'
          sub='Lets the app collect the password itself. Not recommended.'
          checked={draft.directAccessGrantsEnabled}
          onChange={(directAccessGrantsEnabled) => onChange({ directAccessGrantsEnabled })}
        />
        <SwitchRow
          label='Device code grant'
          sub='Sign in on a screen with no keyboard, like a TV or a CLI.'
          checked={draft.oauthDeviceCodeGrantEnabled}
          onChange={(oauthDeviceCodeGrantEnabled) => onChange({ oauthDeviceCodeGrantEnabled })}
        />
      </SwitchCard>
      {show.backchannel ? (
        <Card title='Back-channel logout'>
          <div className='max-w-[760px]'>
            <LabeledInput
              label='Back-channel logout URI'
              mono
              inputMode='url'
              placeholder='https://app.example.com/backchannel-logout'
              value={draft.backchannelLogoutUri}
              error={errors.backchannelLogoutUri}
              hint='Where the server tells your app a session ended. Leave it empty to turn it off.'
              onChange={(backchannelLogoutUri) => onChange({ backchannelLogoutUri })}
            />
          </div>
          <div className='-mx-5 mt-3 -mb-5 border-t border-border px-1'>
            <SwitchRow
              label='Send a session ID'
              sub='Include the sid claim in the logout token.'
              checked={draft.backchannelLogoutSessionRequired}
              onChange={(backchannelLogoutSessionRequired) =>
                onChange({ backchannelLogoutSessionRequired })
              }
            />
          </div>
        </Card>
      ) : null}
      <Card title='Token lifetimes'>
        <p className='-mt-2 mb-4 text-13 text-muted-foreground'>
          Leave a field empty to use the realm default.
        </p>
        <div className='grid max-w-[760px] gap-4 sm:grid-cols-2'>
          {LIFETIMES.map(([key, label]) => (
            <LabeledInput
              key={key}
              label={label}
              inputMode='decimal'
              placeholder='Default'
              suffix='minutes'
              inputClassName='w-28'
              value={draft[key]}
              error={errors[key]}
              onChange={(value) => onChange({ [key]: value })}
            />
          ))}
        </div>
      </Card>
      <Card label='Danger zone' className='border-er/30'>
        <div className='flex flex-wrap items-center gap-4'>
          <div className='min-w-60 flex-1'>
            <h2 className='mb-0.5 text-[15px] font-medium text-er'>Delete application</h2>
            <p className='text-13 leading-5 text-muted-foreground'>
              Apps that use this client ID stop signing users in right away. This cannot be undone.
            </p>
          </div>
          <Button type='button' variant='outlineDanger' disabled={deleting} onClick={onDelete}>
            Delete application
          </Button>
        </div>
      </Card>
    </div>
  )
}
