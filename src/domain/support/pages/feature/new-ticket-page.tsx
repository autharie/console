import { useState } from 'react'

import { useApplications, useDeployments, useOrganisations } from '@/api/shared.api'
import { useCreateTicket } from '@/api/support.api'
import { toast } from '@/components/mockup/layer'
import { go, orgPath, withSearch } from '@/lib/nav'

import { severityOf } from '../../data/catalog'
import { articlesFor } from '../../kb'
import {
  draftToSearch,
  initialSubject,
  resolveDraft,
  validateDraft,
  type ResolvedDraft,
} from '../../new-ticket'
import { toQuery, type NewTicketSearch } from '../../search'
import type { Severity, TicketType } from '../../types'
import { NewTicketView, type NewTicketErrors } from '../ui/new-ticket-view'

type Props = { orgId: string; search: NewTicketSearch }

export function NewTicketPage({ orgId, search }: Props) {
  const allDeployments = useDeployments().data
  const applications = useApplications().data
  const organisations = useOrganisations().data
  const create = useCreateTicket()
  const [initialDep] = useState(search.dep)
  const [typedSubject, setTypedSubject] = useState<string | null>(null)
  const [body, setBody] = useState('')
  const [errors, setErrors] = useState<NewTicketErrors>({})

  if (!allDeployments || !applications) return null

  const deployments = allDeployments.filter((d) => d.orgId === orgId)
  const draft = resolveDraft(search, deployments)
  const subject = typedSubject ?? initialSubject({ dep: initialDep }, deployments)
  const orgName = organisations?.find((o) => o.id === orgId)?.name ?? ''
  const deployment =
    draft.type === 'dep' ? deployments.find((d) => d.id === draft.deploymentId) : undefined

  const sync = (patch: Partial<ResolvedDraft>) =>
    go(
      withSearch(
        orgPath(orgId, 'support/new'),
        toQuery({ ...draftToSearch({ ...draft, ...patch }) })
      ),
      { replace: true }
    )

  const clearError = (key: keyof NewTicketErrors) =>
    setErrors((current) => ({ ...current, [key]: undefined }))

  const pickType = (type: TicketType) => {
    setErrors({})
    const keepCategory = type === 'dep' && draft.type === 'dep'
    sync({
      type,
      category: type === 'dep' ? (keepCategory ? draft.category : 'other') : 'general',
      deploymentId: draft.deploymentId || deployments[0]?.id || '',
    })
  }

  const pickDeployment = (id: string) => {
    const target = deployments.find((d) => d.id === id)
    const category = target?.failure && draft.category === 'other' ? 'provisioning' : draft.category
    sync({ deploymentId: id, category })
  }

  const send = () => {
    const found = validateDraft(draft.type, subject, body)
    if (!draft.type || Object.keys(found).length) {
      setErrors(found)
      toast('Check the highlighted fields')
      setTimeout(() => document.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus())
      return
    }
    create.mutate(
      {
        orgId,
        orgName,
        type: draft.type,
        deploymentId: deployment?.id,
        deploymentName: deployment?.name,
        category: draft.category,
        severity: draft.severity,
        subject,
        body,
        hints: { ref: draft.ref || undefined, app: draft.appId || undefined },
      },
      {
        onSuccess: (ticket) => {
          go(orgPath(orgId, `support/${ticket.id}`))
          const sla = ticket.type === 'dep' ? severityOf(ticket.severity).sla : '1 business day'
          toast(`${ticket.reference} sent. A person answers within ${sla}`)
        },
      }
    )
  }

  return (
    <NewTicketView
      draft={{
        type: draft.type,
        deploymentId: draft.deploymentId,
        category: draft.category,
        severity: draft.severity,
        appId: draft.appId,
        subject,
        body,
      }}
      errors={errors}
      deployments={deployments}
      applications={applications}
      articles={
        draft.type ? articlesFor({ category: draft.category, subject, body, deployment }, 2) : []
      }
      backTarget={orgPath(orgId, 'support')}
      onType={pickType}
      onDeployment={pickDeployment}
      onCategory={(category) => sync({ category })}
      onSeverity={(severity: Severity) => sync({ severity })}
      onApplication={(appId) => sync({ appId })}
      onSubject={(value) => {
        setTypedSubject(value)
        clearError('subject')
      }}
      onBody={(value) => {
        setBody(value)
        clearError('body')
      }}
      onSend={send}
    />
  )
}
