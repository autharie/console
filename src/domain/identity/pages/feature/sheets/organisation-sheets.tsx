import { useState } from 'react'

import {
  useCreateOrganisation,
  useDeleteOrganisation,
  useOrganisationDetail,
  useUpdateOrganisation,
} from '@/api/identity.api'
import { closeLayer, confirmDialog, toast } from '@/components/mockup/layer'
import { Button } from '@/components/ui/button'

import type { OrganisationDetail } from '../../../adapters/iam-result'
import {
  buildOrganisationUpdate,
  changedFieldErrors,
  editAlias,
  emptyOrganisationDraft,
  followAlias,
  hasOrganisationErrors,
  isAliasRejection,
  isDomainRejection,
  isEmptyUpdate,
  ORGANISATION_FIELD_IDS,
  organisationDraftErrors,
  organisationDraftFromOrganisation,
  type OrganisationDraft,
  type OrganisationDraftErrors,
} from '../../../adapters/organisation-draft'
import { messageOf } from '../../../lib/errors'
import { Muted } from '../../ui/form'
import { OrganisationFields } from '../../ui/organisation-fields'
import { CloseFooter, SheetShell, SubmitFooter } from '../sheet-kit'

type Remote = { alias?: string; domain?: string }

type Check = (draft: OrganisationDraft) => OrganisationDraftErrors

function useDraft(initial: OrganisationDraft, followName: boolean, check: Check) {
  const [draft, setDraft] = useState(initial)
  const [manual, setManual] = useState(!followName)
  const [checked, setChecked] = useState(false)
  const [remote, setRemote] = useState<Remote>({})
  const local = checked ? check(draft) : {}
  const errors: OrganisationDraftErrors = {
    ...local,
    ...(remote.alias ? { alias: remote.alias } : {}),
    ...(remote.domain ? { domain: remote.domain } : {}),
  }
  const change = (patch: Partial<OrganisationDraft>) => {
    setDraft((prev) => ({ ...prev, ...patch }))
    if (patch.domain !== undefined) setRemote((prev) => ({ ...prev, domain: undefined }))
  }
  const onName = (name: string) => {
    setDraft((prev) => {
      const next = followAlias({ value: prev.alias, manual }, name)
      return { ...prev, name, alias: next.value }
    })
    setRemote((prev) => (manual ? prev : { ...prev, alias: undefined }))
  }
  const onAlias = (alias: string) => {
    setManual(editAlias(alias).manual)
    setDraft((prev) => ({ ...prev, alias }))
    setRemote((prev) => ({ ...prev, alias: undefined }))
  }
  const validate = () => {
    setChecked(true)
    const found = check(draft)
    if (hasOrganisationErrors(found)) {
      toast('Check the highlighted fields')
      document
        .getElementById(
          ORGANISATION_FIELD_IDS[
            (['name', 'alias', 'description', 'domain', 'redirectUrl'] as const).find(
              (key) => found[key]
            ) ?? 'name'
          ]
        )
        ?.focus()
      return false
    }
    return true
  }
  const reject = (error: unknown) => {
    const message = messageOf(error)
    if (isAliasRejection(message)) {
      setRemote((prev) => ({ ...prev, alias: message }))
      document.getElementById(ORGANISATION_FIELD_IDS.alias)?.focus()
    } else if (isDomainRejection(message)) {
      setRemote((prev) => ({ ...prev, domain: message }))
      document.getElementById(ORGANISATION_FIELD_IDS.domain)?.focus()
    } else toast(message)
  }
  return { draft, errors, change, onName, onAlias, validate, reject }
}

export function NewOrganisationSheet() {
  const create = useCreateOrganisation()
  const { draft, errors, change, onName, onAlias, validate, reject } = useDraft(
    emptyOrganisationDraft(),
    true,
    organisationDraftErrors
  )

  const submit = async () => {
    if (!validate()) return
    try {
      await create.mutateAsync(draft)
      closeLayer()
      toast(`Organisation ${draft.name.trim()} created`)
    } catch (error) {
      reject(error)
    }
  }

  return (
    <SheetShell
      sheetKey='neworg'
      title='New organisation'
      footer={
        <SubmitFooter label='Create organisation' onSubmit={submit} disabled={create.isPending} />
      }
    >
      <OrganisationFields
        draft={draft}
        errors={errors}
        onName={onName}
        onAlias={onAlias}
        onChange={change}
        disabled={create.isPending}
      />
    </SheetShell>
  )
}

export function OrganisationSheet({ id }: { id: string }) {
  const query = useOrganisationDetail(id)
  const org = query.data

  if (!org) {
    return (
      <SheetShell sheetKey={`org:${id}`} title='Organisation' footer={<CloseFooter />}>
        <Muted>
          {query.error ? messageOf(query.error) : 'Asking the data plane for this organisation…'}
        </Muted>
        {query.error ? (
          <Button size='sm' onClick={() => void query.refetch()}>
            Retry
          </Button>
        ) : null}
      </SheetShell>
    )
  }
  return <OrganisationForm key={`${org.id}:${org.updatedAt ?? ''}`} org={org} />
}

function OrganisationForm({ org }: { org: OrganisationDetail }) {
  const update = useUpdateOrganisation()
  const remove = useDeleteOrganisation()
  const { draft, errors, change, onName, onAlias, validate, reject } = useDraft(
    organisationDraftFromOrganisation(org),
    false,
    (current) => changedFieldErrors(org, current)
  )
  const changes = buildOrganisationUpdate(org, draft)
  const busy = update.isPending || remove.isPending

  const submit = async () => {
    if (!validate()) return
    if (isEmptyUpdate(changes)) {
      closeLayer()
      return
    }
    try {
      await update.mutateAsync({ id: org.id, update: changes })
      closeLayer()
      toast('Organisation saved')
    } catch (error) {
      reject(error)
    }
  }

  const confirmDelete = () =>
    confirmDialog({
      title: `Delete organisation ${org.name}?`,
      body: 'The organisation is removed from this realm. This cannot be undone.',
      typeToConfirm: org.name,
      confirmLabel: 'Delete organisation',
      danger: true,
      onConfirm: () => {
        void remove
          .mutateAsync({ id: org.id })
          .then(() => {
            closeLayer()
            toast(`Organisation ${org.name} deleted`)
          })
          .catch((error: unknown) => toast(messageOf(error)))
      },
    })

  return (
    <SheetShell
      sheetKey={`org:${org.id}`}
      title={org.name}
      footer={
        <SubmitFooter
          label='Save'
          onSubmit={submit}
          disabled={busy || isEmptyUpdate(changes)}
          left={
            <Button variant='outlineDanger' disabled={busy} onClick={confirmDelete}>
              Delete…
            </Button>
          }
        />
      }
    >
      <OrganisationFields
        draft={draft}
        errors={errors}
        onName={onName}
        onAlias={onAlias}
        onChange={change}
        disabled={busy}
      />
    </SheetShell>
  )
}
