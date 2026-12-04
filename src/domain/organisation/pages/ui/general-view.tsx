import { Box, CopyButton, Field, PageHeader } from '@/components/mockup'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Switch } from '@/components/ui/switch'

import { MCP_COPY } from '../../adapters/mcp'

export type GeneralForm = {
  name: string
  email: string
  vat: string
  line1: string
  line2: string
  postalCode: string
  city: string
  country: string
}

type GeneralViewProps = {
  orgRef: string
  orgName: string
  form: GeneralForm
  canSave?: boolean
  saving?: boolean
  onFormChange: (patch: Partial<GeneralForm>) => void
  mcp: { enabled: boolean; disabled: boolean; onChange: (next: boolean) => void }
  onSave: () => void
  onCopied: () => void
}

export function GeneralView({
  orgRef,
  orgName,
  form,
  canSave,
  saving,
  onFormChange,
  mcp,
  onSave,
  onCopied,
}: GeneralViewProps) {
  const field = (key: keyof GeneralForm, label: string, hint?: string) => (
    <Field label={label} hint={hint}>
      <Input
        value={form[key]}
        aria-label={label}
        onChange={(e) => onFormChange({ [key]: e.target.value })}
      />
    </Field>
  )
  return (
    <>
      <PageHeader title='General' description='Name and legal details of the organisation.' />
      <Field label='Organisation name'>
        <Input key={orgName} defaultValue={orgName} aria-label='Organisation name' readOnly />
      </Field>
      <div className='grid grid-cols-2 gap-4 max-sm:grid-cols-1'>
        {field('name', 'Legal entity')}
        {field('vat', 'VAT number', 'Printed on invoices.')}
      </div>
      {field('email', 'Billing email')}
      <div className='grid grid-cols-2 gap-4 max-sm:grid-cols-1'>
        {field('line1', 'Billing address')}
        {field('line2', 'Address line 2')}
      </div>
      <div className='grid grid-cols-3 gap-4 max-sm:grid-cols-1'>
        {field('postalCode', 'Postal code')}
        {field('city', 'City')}
        {field('country', 'Country code', 'Two letters, for example FR.')}
      </div>
      <Field label='Organisation ID'>
        <div>
          <CopyButton value={orgRef} strong onCopied={onCopied} />
        </div>
      </Field>
      <Button variant='pri' disabled={canSave === false || saving} onClick={onSave}>
        Save changes
      </Button>
      <Box
        title='AI agents (MCP)'
        actions={
          <Switch
            checked={mcp.enabled}
            disabled={mcp.disabled}
            aria-label='AI agents (MCP)'
            onCheckedChange={mcp.onChange}
          />
        }
      >
        <p className='p-4 text-[13px] text-muted-foreground'>{MCP_COPY}</p>
      </Box>
    </>
  )
}
