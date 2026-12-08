import { useMemo, useRef, useState } from 'react'
import { useBlocker, useParams, useSearch } from '@tanstack/react-router'

import { useIssuer } from '@/api/deployment.api'
import {
  useApplicationDetail,
  useDeleteApplication,
  useRevealApplicationSecret,
  useUpdateApplication,
} from '@/api/identity.api'
import { confirmDialog, toast } from '@/components/mockup/layer'
import { applicationPath, applicationsPath, go, type Target } from '@/lib/nav'

import {
  buildUpdate,
  countChanges,
  draftErrors,
  detailType,
  draftFromDetail,
  hasErrors,
  type ApplicationDraft,
} from '../../adapters/application-draft'
import {
  applicationTypeMeta,
  availableTabs,
  kindOf,
  resolveTab,
} from '../../adapters/application-type'
import type { ApplicationDetail } from '../../adapters/iam-result'
import { messageOf } from '../../lib/errors'
import { ApplicationAccess } from '../ui/application-access'
import {
  ApplicationHeader,
  ApplicationTabs,
  SaveBar,
  type TabItem,
} from '../ui/application-detail-page'
import { ApplicationOverview } from '../ui/application-overview'
import { ApplicationSecret } from '../ui/application-secret'
import { ApplicationSettings } from '../ui/application-settings'
import { useRealmIds } from './hooks'
import { QueryGate } from './query-state'
import { parseApplicationTab, type ApplicationTab, type Raw } from './search'

const LEAVE_PROMPT = 'You have unsaved changes. Leave this page and discard them?'

export function ApplicationFeature() {
  const { applicationId = '' } = useParams({ strict: false }) as { applicationId?: string }
  const { orgId, deploymentId, realmId } = useRealmIds()
  const query = useApplicationDetail(applicationId)
  const detail = query.data?.detail

  return (
    <div className='mx-auto max-w-[1040px]'>
      <QueryGate
        title='Application'
        isLoading={query.isLoading || !detail}
        error={query.error}
        retry={() => void query.refetch()}
        hint='Asking the data plane for this application…'
      >
        {detail ? (
          <ApplicationView
            key={detail.id}
            detail={detail}
            orgId={orgId}
            deploymentId={deploymentId}
            realmId={realmId}
          />
        ) : null}
      </QueryGate>
    </div>
  )
}

type ViewProps = {
  detail: ApplicationDetail
  orgId: string
  deploymentId: string
  realmId: string
}

function ApplicationView({ detail, orgId, deploymentId, realmId }: ViewProps) {
  const raw = useSearch({ strict: false }) as Raw
  const search = useMemo(() => parseApplicationTab(raw), [raw])
  const issuer = useIssuer(deploymentId, realmId)
  const update = useUpdateApplication()
  const remove = useDeleteApplication()
  const reveal = useRevealApplicationSecret()
  const [edit, setEdit] = useState<ApplicationDraft | null>(null)
  const leaving = useRef(false)

  const base = useMemo(() => draftFromDetail(detail), [detail])
  const draft = edit ?? base
  const type = detailType(detail)
  const meta = applicationTypeMeta(type)
  const errors = draftErrors(draft, type)
  const changes = edit ? countChanges(detail, edit) : 0
  const kind = kindOf(type)
  const tabLabels: Record<ApplicationTab, string> = {
    overview: 'Overview',
    access: 'Access',
    settings: 'Settings',
    secret: 'Secret',
  }
  const tabs: TabItem<ApplicationTab>[] = availableTabs(type).map((key) => ({
    key,
    label: tabLabels[key],
  }))
  const tab = resolveTab(type, search.tab)

  useBlocker({
    shouldBlockFn: ({ current, next }) => {
      if (leaving.current || changes === 0 || current.pathname === next.pathname) return false
      return !window.confirm(LEAVE_PROMPT)
    },
    enableBeforeUnload: () => changes > 0 && !leaving.current,
  })

  const patch = (change: Partial<ApplicationDraft>) =>
    setEdit((previous) => ({ ...(previous ?? base), ...change }))

  const open = (next: ApplicationTab, code = search.code) => {
    const target = applicationPath(orgId, deploymentId, realmId, detail.id)
    const params: Record<string, string> = {}
    if (next !== 'overview') params.tab = next
    if (code) params.code = code
    const withParams: Target = Object.keys(params).length ? { ...target, search: params } : target
    go(withParams, { replace: true })
  }

  const leave = () => go(applicationsPath(orgId, deploymentId, realmId))

  const save = async () => {
    if (!edit || hasErrors(errors)) return
    const body = buildUpdate(detail, edit)
    if (Object.keys(body).length === 0) {
      setEdit(null)
      return
    }
    try {
      await update.mutateAsync({ id: detail.id, ...body })
      setEdit(null)
      toast('Saved')
    } catch (error) {
      toast(messageOf(error))
    }
  }

  const confirmDelete = () =>
    confirmDialog({
      title: `Delete ${detail.name}?`,
      body: 'Its client ID and secret stop working and users can no longer sign in to it. This cannot be undone.',
      typeToConfirm: detail.name,
      confirmLabel: 'Delete application',
      danger: true,
      onConfirm: async () => {
        try {
          await remove.mutateAsync({ id: detail.id })
          leaving.current = true
          leave()
          toast(`${detail.name} deleted`)
        } catch (error) {
          toast(messageOf(error))
        }
      },
    })

  const revealSecret = async (): Promise<string | null> => {
    try {
      return await reveal.mutateAsync({ id: detail.id })
    } catch (error) {
      toast(messageOf(error))
      return null
    }
  }

  const copySecret = (secret: string) => {
    void navigator.clipboard?.writeText(secret)
    toast('Copied')
  }

  return (
    <>
      <ApplicationHeader
        name={detail.name}
        typeLabel={meta.label}
        kind={kind}
        enabled={detail.enabled}
        clientId={detail.clientId}
        onBack={leave}
      />
      <ApplicationTabs tabs={tabs} value={tab} onChange={(next) => open(next)}>
        {tab === 'overview' ? (
          <ApplicationOverview
            detail={detail}
            type={type}
            issuer={issuer}
            language={search.code ?? 'js'}
            onLanguage={(code) => open(tab, code === 'js' ? undefined : code)}
            onCopied={() => toast('Copied')}
          />
        ) : null}
        {tab === 'access' && kind ? (
          <ApplicationAccess kind={kind} draft={draft} onChange={patch} />
        ) : null}
        {tab === 'settings' ? (
          <ApplicationSettings
            type={type}
            clientId={detail.clientId}
            draft={draft}
            errors={errors}
            deleting={remove.isPending}
            onChange={patch}
            onCopied={() => toast('Copied')}
            onDelete={confirmDelete}
          />
        ) : null}
        {tab === 'secret' ? (
          <ApplicationSecret
            pending={reveal.isPending}
            onReveal={revealSecret}
            onCopySecret={copySecret}
          />
        ) : null}
      </ApplicationTabs>
      {changes > 0 ? (
        <SaveBar
          changes={changes}
          saving={update.isPending}
          invalid={hasErrors(errors)}
          onDiscard={() => setEdit(null)}
          onSave={() => void save()}
        />
      ) : null}
    </>
  )
}
