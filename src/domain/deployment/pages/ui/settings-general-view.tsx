import { CopyButton, Field, PageHeader, RowList, SectionTitle } from '@/components/mockup'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'

import { WINDOWS } from '../../data/settings'
import type { GeneralSettings } from '../../types'
import { SimpleSelect } from './simple-select'

type Props = {
  draft: GeneralSettings
  changes: number
  onChange: (patch: Partial<GeneralSettings>) => void
  onReset: () => void
  onSave: () => void
  onCopied: () => void
}

export function SettingsGeneralView({
  draft,
  changes,
  onChange,
  onReset,
  onSave,
  onCopied,
}: Props) {
  return (
    <>
      <PageHeader
        title='General'
        description='How this deployment is named and when it may be changed.'
      />
      <Field label='Name' hint='Used in URLs and the API. Lowercase, digits and dashes.'>
        <Input
          value={draft.name}
          aria-label='Name'
          onChange={(e) => onChange({ name: e.target.value })}
        />
      </Field>
      <Field label='Description'>
        <Input
          value={draft.description}
          aria-label='Description'
          onChange={(e) => onChange({ description: e.target.value })}
        />
      </Field>
      <SectionTitle
        title='Maintenance window'
        description='Upgrades and restarts happen only in this window, Paris time.'
      />
      <div className='max-w-[280px]'>
        <SimpleSelect
          label='Maintenance window'
          value={draft.window}
          onChange={(window) => onChange({ window })}
          options={WINDOWS}
        />
      </div>
      <SectionTitle title='Identifiers' description='For support requests and the API.' />
      <div className='-mx-4 max-w-[560px]'>
        <RowList
          rows={[
            {
              label: 'Deployment ID',
              value: <CopyButton value='dep_01HV7Q2M' strong onCopied={onCopied} />,
            },
            {
              label: 'Namespace',
              value: <span className='font-mono'>tenant-acme-sante-prod</span>,
            },
            { label: 'Created', value: 'Mar 4, 2026 by Nathael B.' },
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
