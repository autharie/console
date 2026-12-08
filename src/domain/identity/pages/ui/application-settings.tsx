import { useId, type ReactNode } from 'react'

import { Button } from '@/components/ui/button'

import type { ApplicationDraft, DraftErrors } from '../../adapters/application-draft'
import { Card, LabeledInput } from './detail-fields'
import { SwitchRow } from './form'

type SettingsProps = {
  clientId: string
  draft: ApplicationDraft
  errors: DraftErrors
  deleting: boolean
  onChange: (patch: Partial<ApplicationDraft>) => void
  onDelete: () => void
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
  clientId,
  draft,
  errors,
  deleting,
  onChange,
  onDelete,
}: SettingsProps) {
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
          <LabeledInput
            label='Client ID'
            value={clientId}
            readOnly
            mono
            hint='The client ID never changes: your apps use it.'
          />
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
        <SwitchRow
          label='Require PKCE'
          sub='Proof key for code exchange. Keep it on for browser and mobile apps.'
          checked={draft.requirePkce}
          onChange={(requirePkce) => onChange({ requirePkce })}
        />
        <SwitchRow
          label='Require consent'
          sub='Ask users to approve what the application can read.'
          checked={draft.consentRequired}
          onChange={(consentRequired) => onChange({ consentRequired })}
        />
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
