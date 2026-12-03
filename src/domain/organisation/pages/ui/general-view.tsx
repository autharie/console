import { CopyButton, Field, PageHeader } from '@/components/mockup'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'

type GeneralViewProps = {
  orgRef: string
  orgName: string
  onSave: () => void
  onCopied: () => void
}

export function GeneralView({ orgRef, orgName, onSave, onCopied }: GeneralViewProps) {
  return (
    <>
      <PageHeader title='General' description='Name and legal details of the organisation.' />
      <Field label='Organisation name'>
        <Input key={orgName} defaultValue={orgName} aria-label='Organisation name' />
      </Field>
      <div className='grid grid-cols-2 gap-4 max-sm:grid-cols-1'>
        <Field label='Legal entity'>
          <Input defaultValue='Acme Santé SAS' aria-label='Legal entity' />
        </Field>
        <Field label='VAT number' hint='Printed on invoices.'>
          <Input defaultValue='FR 12 345678901' aria-label='VAT number' />
        </Field>
      </div>
      <Field label='Billing address'>
        <Input defaultValue='14 rue de la Paix, 75002 Paris, France' aria-label='Billing address' />
      </Field>
      <Field label='Organisation ID'>
        <div>
          <CopyButton value={orgRef} strong onCopied={onCopied} />
        </div>
      </Field>
      <Button variant='pri' onClick={onSave}>
        Save changes
      </Button>
    </>
  )
}
