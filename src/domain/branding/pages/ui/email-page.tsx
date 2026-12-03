import { Callout, Field, PageHeader, StatusBadge } from '@/components/mockup'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'

import { EMAIL_PROVIDERS, SES_REGIONS } from '../../data/providers'
import type { SmtpBadge } from '../../adapters/smtp'
import type { EmailProvider } from '../../types'
import { OptionCards } from './option-cards'

export type EmailValues = {
  host: string
  port: string
  username: string
  password: string
  token: string
  accessKey: string
  region: string
  from: string
}

type EmailPageProps = {
  provider: EmailProvider
  values: EmailValues
  onProvider: (provider: EmailProvider) => void
  onChange: (key: keyof EmailValues, value: string) => void
  onTest: () => void
  onSave: () => void
  saving?: boolean
  status?: SmtpBadge | null
}

const row = 'grid grid-cols-2 gap-4 max-sm:grid-cols-1'

export function EmailPage({
  provider,
  values,
  onProvider,
  onChange,
  onTest,
  onSave,
  saving,
  status,
}: EmailPageProps) {
  const text = (key: keyof EmailValues, label: string, type?: string, placeholder?: string) => (
    <Field label={label}>
      <Input
        aria-label={label}
        type={type}
        placeholder={placeholder}
        value={values[key]}
        onChange={(e) => onChange(key, e.target.value)}
      />
    </Field>
  )
  return (
    <>
      <PageHeader title='Email provider' description='Verification, reset and invitation emails.' />
      <Callout tone='wa' icon='tri' className='mb-5'>
        Emails are sent from <b className='font-medium'>noreply@autharie.cloud</b> through the
        shared relay. Use your own provider before going to production.
      </Callout>
      <Field label='Provider'>
        <OptionCards
          label='Provider'
          options={EMAIL_PROVIDERS}
          value={provider}
          onChange={onProvider}
        />
      </Field>
      {provider === 'SMTP' ? (
        <>
          {status ? (
            <div className='mb-3'>
              <StatusBadge tone={status.tone}>{status.label}</StatusBadge>
            </div>
          ) : null}
          <div className={row}>
            {text('host', 'Host')}
            {text('port', 'Port')}
          </div>
          <div className={row}>
            {text('username', 'Username')}
            {text('password', 'Password', 'password')}
          </div>
        </>
      ) : provider === 'Postmark' ? (
        text('token', 'Server API token', 'password', 'pm_…')
      ) : (
        <div className={row}>
          {text('accessKey', 'Access key ID', undefined, 'AKIA…')}
          <Field label='Region'>
            <Select value={values.region} onValueChange={(v) => onChange('region', v)}>
              <SelectTrigger aria-label='Region'>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {SES_REGIONS.map((r) => (
                  <SelectItem key={r} value={r}>
                    {r}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
        </div>
      )}
      {text('from', 'From address')}
      <div className='flex flex-wrap gap-2'>
        <Button onClick={onTest}>Send test email</Button>
        <Button variant='pri' disabled={saving} onClick={onSave}>
          Save
        </Button>
      </div>
    </>
  )
}
