import { Callout, Field, PageHeader } from '@/components/mockup'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'

import { PHONE_PROVIDERS } from '../../data/providers'
import type { PhoneProvider } from '../../types'
import { OptionCards } from './option-cards'

export type PhoneValues = { key: string; secret: string; sender: string }

type PhonePageProps = {
  provider: PhoneProvider
  values: PhoneValues
  onProvider: (provider: PhoneProvider) => void
  onChange: (key: keyof PhoneValues, value: string) => void
  onTest: () => void
  onSave: () => void
}

export function PhonePage({
  provider,
  values,
  onProvider,
  onChange,
  onTest,
  onSave,
}: PhonePageProps) {
  const twilio = provider === 'Twilio'
  const keyLabel = twilio ? 'Account SID' : 'API key'
  const secretLabel = twilio ? 'Auth token' : 'API secret'
  return (
    <>
      <PageHeader
        title='Phone provider'
        description='For SMS codes and phone number verification.'
      />
      <Field label='Provider'>
        <OptionCards
          label='Provider'
          options={PHONE_PROVIDERS}
          value={provider}
          onChange={onProvider}
        />
      </Field>
      {provider === 'None' ? (
        <Callout tone='in' icon='info'>
          SMS is off. Passkeys and TOTP do not need a phone provider.
        </Callout>
      ) : (
        <>
          <div className='grid grid-cols-2 gap-4 max-sm:grid-cols-1'>
            <Field label={keyLabel}>
              <Input
                aria-label={keyLabel}
                placeholder='AC…'
                value={values.key}
                onChange={(e) => onChange('key', e.target.value)}
              />
            </Field>
            <Field label={secretLabel}>
              <Input
                aria-label={secretLabel}
                type='password'
                value={values.secret}
                onChange={(e) => onChange('secret', e.target.value)}
              />
            </Field>
          </div>
          <Field label='Sender'>
            <Input
              aria-label='Sender'
              placeholder='+33 7 00 00 00 00 or ACMESANTE'
              value={values.sender}
              onChange={(e) => onChange('sender', e.target.value)}
            />
          </Field>
          <div className='flex gap-2'>
            <Button onClick={onTest}>Send test SMS</Button>
            <Button variant='pri' onClick={onSave}>
              Save
            </Button>
          </div>
        </>
      )}
    </>
  )
}
