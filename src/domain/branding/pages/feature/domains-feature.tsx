import { useEffect } from 'react'
import { useSearch } from '@tanstack/react-router'

import { useCustomDomains, useRemoveCustomDomain, useVerifyCustomDomain } from '@/api/branding.api'
import { useBrandingScope } from '@/api/branding.themes'
import { isApiError } from '@/api/http'
import { EmptyState } from '@/components/mockup'
import { confirmDialog, openSheetByKey, toast } from '@/components/mockup/layer'
import { Skeleton } from '@/components/ui/skeleton'

import { verifyFailureMessage, type CustomDomain } from '../../adapters/custom-domain'
import { parseDomainsSearch } from '../../search'
import { DomainsPage } from '../ui/domains-page'
import { messageOf } from './message'
import { QueryError } from './query-error'
import { useSearchNav } from './use-search-nav'

export function DomainsFeature() {
  const scope = useBrandingScope()
  const search = parseDomainsSearch(useSearch({ strict: false }))
  const setSearch = useSearchNav()
  const { data: domains, error, refetch } = useCustomDomains()
  const verify = useVerifyCustomDomain()
  const remove = useRemoveCustomDomain()

  useEffect(() => {
    if (search.sheet) openSheetByKey(search.sheet)
  }, [search.sheet])

  if (!scope.orgId || !scope.deploymentId)
    return <EmptyState>Pick a deployment to manage its custom domains.</EmptyState>
  if (error && domains === undefined)
    return <QueryError error={error} onRetry={() => void refetch()} />
  if (!domains) return <Skeleton className='h-40 w-full' />

  const check = (domain: CustomDomain) =>
    verify.mutate(domain.id, {
      onSuccess: (checked) =>
        toast(
          checked.status === 'verified'
            ? `${checked.name} verified`
            : (checked.lastError ?? `${checked.name} is still waiting for DNS`)
        ),
      onError: (failure) =>
        toast(
          isApiError(failure)
            ? verifyFailureMessage(failure.status, failure.message)
            : messageOf(failure)
        ),
    })

  const confirmRemove = (domain: CustomDomain) =>
    confirmDialog({
      title: `Remove ${domain.name}?`,
      body: 'The domain is forgotten. You can add it again later.',
      confirmLabel: 'Remove domain',
      danger: true,
      onConfirm: () =>
        remove.mutate(domain.id, {
          onSuccess: () => toast(`${domain.name} removed`),
          onError: (failure) => toast(messageOf(failure)),
        }),
    })

  return (
    <DomainsPage
      domains={domains}
      now={Date.now()}
      checking={verify.isPending ? (verify.variables ?? null) : null}
      onAdd={() => setSearch({ sheet: 'newdomain' })}
      onCheck={check}
      onRemove={confirmRemove}
    />
  )
}
