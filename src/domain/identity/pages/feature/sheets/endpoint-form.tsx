import { Callout, Field, Icon, SectionTitle } from '@/components/mockup'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'

import type { EventGroup } from '../../../adapters/webhook-catalog'
import { draftPolicy, formatSeconds, type HeaderDraft } from '../../../lib/webhooks'
import { ChipPicker, FieldRow, SwitchBox, SwitchRow, TextField } from '../../ui/form'
import type { EndpointForm } from './endpoint-draft'

type FormProps = { form: EndpointForm }
type FieldsProps = FormProps & { events: ReadonlyArray<EventGroup> }

function HeadersEditor({ form }: FormProps) {
  const { values, set, errors } = form
  const rows = values.headers
  const patch = (index: number, change: Partial<HeaderDraft>) =>
    set(
      'headers',
      rows.map((r, i) => (i === index ? { ...r, ...change } : r))
    )
  return (
    <Field
      label='Headers'
      hint='Sent with every call, for example to authenticate Autharie. Values are never shown again.'
      error={errors.hdr}
    >
      <div className='grid gap-2'>
        {rows.map((row, i) => (
          <div key={i} className='grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_28px] gap-2'>
            <Input
              aria-label='Header name'
              className='h-8'
              placeholder='X-Api-Key'
              value={row.name}
              onChange={(e) => patch(i, { name: e.target.value })}
            />
            <Input
              aria-label='Header value'
              className='h-8'
              type='password'
              autoComplete='off'
              placeholder={row.kept ? 'Unchanged' : 'Value'}
              value={row.value}
              onChange={(e) => patch(i, { value: e.target.value })}
            />
            <Button
              size='sm-icon'
              variant='ghost'
              aria-label='Remove header'
              onClick={() =>
                set(
                  'headers',
                  rows.filter((_, k) => k !== i)
                )
              }
            >
              <Icon name='x' />
            </Button>
          </div>
        ))}
        {rows.length < 10 ? (
          <div>
            <Button
              size='sm'
              onClick={() => set('headers', [...rows, { name: '', value: '', kept: false }])}
            >
              <Icon name='plus' />
              Add header
            </Button>
          </div>
        ) : null}
      </div>
    </Field>
  )
}

function RetryEditor({ form }: FormProps) {
  const { values, set, errors } = form
  const policy = draftPolicy(values)
  return (
    <>
      <SectionTitle
        title='Retry policy'
        description='A failed call is retried with a growing delay. Leave a field empty to use the default.'
      />
      <FieldRow>
        <TextField
          label='Max attempts'
          inputMode='numeric'
          placeholder='Default 3'
          value={values.ra}
          error={errors.ra}
          onChange={(v) => set('ra', v)}
        />
        <TextField
          label='Base delay'
          inputMode='numeric'
          placeholder='Default 30'
          suffix='s'
          value={values.rb}
          error={errors.rb}
          onChange={(v) => set('rb', v)}
        />
      </FieldRow>
      <FieldRow>
        <TextField
          label='Max delay'
          inputMode='numeric'
          placeholder='Default 300'
          suffix='s'
          value={values.rm}
          error={errors.rm}
          onChange={(v) => set('rm', v)}
        />
        <TextField
          label='Time limit'
          inputMode='numeric'
          placeholder='Default 60'
          suffix='min'
          value={values.rt}
          error={errors.rt}
          onChange={(v) => set('rt', v)}
        />
      </FieldRow>
      <Callout tone='neutral' icon='info'>
        Effective: up to <b className='font-medium'>{policy.att}</b> attempts, starting at{' '}
        <b className='font-medium'>{formatSeconds(policy.base)}</b> and doubling up to{' '}
        <b className='font-medium'>{formatSeconds(policy.max)}</b>, giving up after{' '}
        <b className='font-medium'>{formatSeconds(policy.tot * 60)}</b>.
      </Callout>
    </>
  )
}

export function EndpointFields({ form, events }: FieldsProps) {
  const { values, set, errors } = form
  return (
    <>
      <TextField
        label='Name'
        placeholder='CRM sync'
        hint='Optional. Shown in lists instead of the URL.'
        value={values.name}
        error={errors.name}
        onChange={(v) => set('name', v)}
      />
      <TextField
        label='URL'
        placeholder='https://api.example.com/hooks/autharie'
        hint='HTTPS only. We send a POST with a JSON body.'
        value={values.url}
        error={errors.url}
        onChange={(v) => set('url', v)}
      />
      <TextField
        label='Description'
        placeholder='What this endpoint does'
        value={values.desc}
        onChange={(v) => set('desc', v)}
      />
      {events.map((group, i) => (
        <ChipPicker
          key={group.group}
          label={i === 0 ? `Events · ${group.group}` : group.group}
          options={group.names}
          value={values.events}
          error={i === 0 ? errors.events : undefined}
          onChange={(v) => set('events', v)}
        />
      ))}
      <SwitchBox>
        <SwitchRow
          label='Enabled'
          sub='Disabled endpoints receive nothing. Their history is kept.'
          checked={values.enabled}
          onChange={(v) => set('enabled', v)}
        />
      </SwitchBox>
      <div className='mt-6' />
      <HeadersEditor form={form} />
      <RetryEditor form={form} />
    </>
  )
}
