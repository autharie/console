import { useId, useState } from 'react'

import {
  useCreateEmailTemplate,
  useDeleteEmailTemplate,
  useEmailTemplate,
  useExportEmailTemplate,
  useRenameEmailTemplate,
} from '@/api/email-template.api'
import { CopyButton, Tag } from '@/components/mockup'
import { closeLayer, confirmDialog, toast } from '@/components/mockup/layer'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { messageOf } from '@/domain/identity/lib/errors'
import { CloseFooter, SheetShell, SubmitFooter } from '@/domain/identity/pages/feature/sheet-kit'
import { CodeBlock, Muted } from '@/domain/identity/pages/ui/form'

import {
  MAX_TEMPLATE_NAME,
  emailTypeLabel,
  emptyTemplateDraft,
  exportFileName,
  exportMime,
  hasTemplateErrors,
  nameError,
  sameName,
  templateDraftErrors,
  type ExportFormat,
  type TemplateDetail,
  type TemplateDraft,
} from '../../../adapters/template'
import { toFerriskey } from '../../../adapters/ferriskey-structure'
import { presetDoc } from '../../../model/presets'
import { downloadFile } from '../../../lib/download'
import { FieldFrame, NewTemplateFields } from '../../ui/template-fields'
import { useOpenBuilder } from '../use-open-builder'

export function NewTemplateSheet() {
  const create = useCreateEmailTemplate()
  const [draft, setDraft] = useState<TemplateDraft>(emptyTemplateDraft)
  const [checked, setChecked] = useState(false)
  const errors = checked ? templateDraftErrors(draft) : {}
  const openBuilder = useOpenBuilder()

  const submit = async () => {
    setChecked(true)
    if (hasTemplateErrors(templateDraftErrors(draft))) {
      toast('Check the highlighted fields')
      return
    }
    try {
      await create.mutateAsync(draft)
      closeLayer()
      toast(`Template ${draft.name.trim()} created`)
    } catch (error) {
      toast(messageOf(error))
    }
  }

  const startInBuilder = async () => {
    setChecked(true)
    if (nameError(draft.name)) {
      toast('Check the highlighted fields')
      return
    }
    try {
      const created = await create.mutateAsync({
        name: draft.name,
        emailType: draft.emailType,
        structure: toFerriskey(presetDoc(draft.emailType)),
      })
      closeLayer()
      openBuilder(created.id)
    } catch (error) {
      toast(messageOf(error))
    }
  }

  return (
    <SheetShell
      sheetKey='newtemplate'
      title='New template'
      footer={
        <SubmitFooter
          label='Create template'
          onSubmit={submit}
          disabled={create.isPending}
          left={
            <Button disabled={create.isPending} onClick={() => void startInBuilder()}>
              Start in the builder
            </Button>
          }
        />
      }
    >
      <NewTemplateFields
        draft={draft}
        errors={errors}
        onChange={(patch) => setDraft((prev) => ({ ...prev, ...patch }))}
        disabled={create.isPending}
      />
    </SheetShell>
  )
}

export function TemplateSheet({ id }: { id: string }) {
  const query = useEmailTemplate(id)
  const template = query.data

  if (!template) {
    return (
      <SheetShell sheetKey={`template:${id}`} title='Email template' footer={<CloseFooter />}>
        <Muted>
          {query.error ? messageOf(query.error) : 'Asking the data plane for this template…'}
        </Muted>
        {query.error ? (
          <Button size='sm' onClick={() => void query.refetch()}>
            Retry
          </Button>
        ) : null}
      </SheetShell>
    )
  }
  return <TemplateDetailView key={template.id} template={template} />
}

function TemplateDetailView({ template }: { template: TemplateDetail }) {
  const base = useId()
  const rename = useRenameEmailTemplate()
  const remove = useDeleteEmailTemplate()
  const exported = useExportEmailTemplate()
  const openBuilder = useOpenBuilder()
  const [name, setName] = useState(template.name)
  const [checked, setChecked] = useState(false)
  const error = checked ? nameError(name) : undefined
  const unchanged = sameName(name, template.name)
  const busy = rename.isPending || remove.isPending

  const save = async () => {
    setChecked(true)
    if (nameError(name)) return
    try {
      await rename.mutateAsync({ id: template.id, name })
      setName(name.trim())
      toast('Template renamed')
    } catch (failure) {
      toast(messageOf(failure))
    }
  }

  const download = async (format: ExportFormat) => {
    try {
      const file = await exported.mutateAsync({ id: template.id, format })
      downloadFile(
        exportFileName(template.name, file.format),
        exportMime(file.format),
        file.content
      )
    } catch (failure) {
      toast(messageOf(failure))
    }
  }

  const confirmDelete = () =>
    confirmDialog({
      title: `Delete template ${template.name}?`,
      body: 'Emails that use it stop being sent with this design. This cannot be undone.',
      typeToConfirm: template.name,
      confirmLabel: 'Delete template',
      danger: true,
      onConfirm: () => {
        void remove
          .mutateAsync({ id: template.id })
          .then(() => {
            closeLayer()
            toast(`Template ${template.name} deleted`)
          })
          .catch((failure: unknown) => toast(messageOf(failure)))
      },
    })

  return (
    <SheetShell
      sheetKey={`template:${template.id}`}
      title={
        <>
          <span className='break-words'>{template.name}</span>
          <Tag tone='br'>{emailTypeLabel(template.emailType)}</Tag>
        </>
      }
      footer={
        <CloseFooter
          left={
            <>
              <Button variant='outlineDanger' disabled={busy} onClick={confirmDelete}>
                Delete…
              </Button>
              <Button
                variant='pri'
                onClick={() => {
                  closeLayer()
                  openBuilder(template.id)
                }}
              >
                Edit in the builder
              </Button>
            </>
          }
        />
      }
    >
      <FieldFrame id={`${base}-name`} label='Name' error={error}>
        {(describedBy) => (
          <div className='flex gap-2'>
            <Input
              id={`${base}-name`}
              value={name}
              disabled={busy}
              maxLength={MAX_TEMPLATE_NAME * 2}
              autoComplete='off'
              aria-invalid={error ? true : undefined}
              aria-describedby={describedBy}
              onChange={(e) => setName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !unchanged) void save()
              }}
            />
            <Button variant='pri' disabled={busy || unchanged} onClick={() => void save()}>
              Save
            </Button>
          </div>
        )}
      </FieldFrame>
      <FieldFrame id={`${base}-type`} label='Type'>
        {() => (
          <Input
            id={`${base}-type`}
            value={emailTypeLabel(template.emailType)}
            readOnly
            aria-readonly='true'
          />
        )}
      </FieldFrame>
      <div className='mb-2 flex items-center gap-2'>
        <span id={`${base}-mjml`} className='flex-1 text-13 font-medium'>
          MJML source
        </span>
        <CopyButton value={template.mjml} label='Copy' onCopied={() => toast('MJML copied')} />
      </div>
      <div
        className='mb-4 max-h-[50vh] overflow-auto rounded-md'
        role='region'
        aria-labelledby={`${base}-mjml`}
        tabIndex={0}
      >
        <CodeBlock>{template.mjml}</CodeBlock>
      </div>
      <div className='mb-4 flex flex-wrap gap-2'>
        <Button disabled={exported.isPending} onClick={() => void download('mjml')}>
          Export MJML
        </Button>
        <Button disabled={exported.isPending} onClick={() => void download('json')}>
          Export JSON
        </Button>
      </div>
    </SheetShell>
  )
}
