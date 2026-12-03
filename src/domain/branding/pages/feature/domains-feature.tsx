import { useEffect } from 'react'
import { useSearch } from '@tanstack/react-router'

import { useDomains, useRemoveDomain, useVerifyDomain } from '@/api/branding.api'
import { confirmDialog, openSheetByKey, toast } from '@/components/mockup/layer'
import { Skeleton } from '@/components/ui/skeleton'

import { dnsRecordsFor, parseDomainsSearch } from '../../search'
import type { CustomDomain } from '../../types'
import { useSearchNav } from './use-search-nav'
import { DomainsPage } from '../ui/domains-page'

export function DomainsFeature() {
  const search = parseDomainsSearch(useSearch({ strict: false }))
  const setSearch = useSearchNav()
  const { data: domains } = useDomains()
  const verify = useVerifyDomain()
  const remove = useRemoveDomain()

  useEffect(() => {
    if (search.sheet) openSheetByKey(search.sheet)
  }, [search.sheet])

  if (!domains) return <Skeleton className='h-40 w-full' />

  const waiting = domains.filter((d) => d.status === 'wa')
  const pending = waiting.find((d) => d.id === search.dns) ?? waiting[0] ?? null

  const check = (domain: CustomDomain) =>
    verify.mutate(domain.id, {
      onSuccess: () => toast(`${domain.name} verified, certificate issued`),
    })

  const confirmRemove = (domain: CustomDomain) =>
    confirmDialog({
      title: `Remove ${domain.name}?`,
      body:
        domain.status === 'ok'
          ? 'Links using this domain stop working. Applications must use the default issuer again.'
          : 'It was never verified, so nothing uses it.',
      confirmLabel: 'Remove domain',
      danger: true,
      onConfirm: () =>
        remove.mutate(domain.id, { onSuccess: () => toast(`${domain.name} removed`) }),
    })

  return (
    <DomainsPage
      domains={domains}
      pending={pending}
      records={pending ? [...dnsRecordsFor(pending.name)] : []}
      onAdd={() => setSearch({ sheet: 'newdomain' })}
      onCheck={check}
      onShowRecords={(d) => setSearch({ dns: d.id })}
      onRenew={() => toast('Certificate renewal started')}
      onRemove={confirmRemove}
    />
  )
}
