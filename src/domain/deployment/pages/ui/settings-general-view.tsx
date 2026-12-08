import { CopyButton, Field, PageHeader, RowList, SectionTitle } from '@/components/mockup'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'

type Props = {
  identifiers: { id: string; namespace: string; created: string }
  name: string
  changes: number
  onChange: (name: string) => void
  onReset: () => void
  onSave: () => void
  onCopied: () => void
}

export function SettingsGeneralView({
  identifiers,
  name,
  changes,
  onChange,
  onReset,
  onSave,
  onCopied,
}: Props) {
  return (
    <>
      <PageHeader title='General' description='How this deployment is named.' />
      <Field label='Name' hint='Used in URLs and the API. Lowercase, digits and dashes.'>
        <Input value={name} aria-label='Name' onChange={(e) => onChange(e.target.value)} />
      </Field>
      <SectionTitle title='Identifiers' description='For support requests and the API.' />
      <div className='-mx-4 max-w-[560px]'>
        <RowList
          rows={[
            {
              label: 'Deployment ID',
              value: <CopyButton value={identifiers.id} strong onCopied={onCopied} />,
            },
            {
              label: 'Namespace',
              value: <span className='font-mono'>{identifiers.namespace}</span>,
            },
            { label: 'Created', value: identifiers.created },
          ]}
        />
      </div>
      {changes ? (
        <div className='pointer-events-none fixed inset-x-0 bottom-[calc(20px+env(safe-area-inset-bottom,0px))] z-30 flex justify-center px-4'>
          <div className='pointer-events-auto flex w-max max-w-full animate-save-in items-center gap-3 rounded-lg bg-foreground py-2 pr-2 pl-4 text-[13px] text-background shadow-pop'>
            <span>
              {changes} unsaved change{changes > 1 ? 's' : ''}
            </span>
            <Button size='sm' variant='ghost' className='text-background' onClick={onReset}>
              Reset
            </Button>
            <Button size='sm' variant='pri' onClick={onSave}>
              Save
            </Button>
          </div>
        </div>
      ) : null}
    </>
  )
}
