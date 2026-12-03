import { useEffect } from 'react'
import { useParams } from '@tanstack/react-router'

import { toast } from '@/components/mockup/layer'

import { messageOf } from '../../lib/errors'

import { DEFAULT_PAGE_SIZE, type PageSearch } from './search'

export function useRealmIds() {
  const params = useParams({ strict: false }) as Record<string, string | undefined>
  return {
    orgId: params.orgId ?? '',
    deploymentId: params.deploymentId ?? '',
    realmId: params.realmId ?? '',
  }
}

export function paging<T>(
  items: readonly T[],
  search: PageSearch,
  update: (patch: Partial<PageSearch>) => void,
  defaultSize = DEFAULT_PAGE_SIZE
) {
  const pageSize = search.pageSize ?? defaultSize
  const pageCount = Math.max(1, Math.ceil(items.length / pageSize))
  const page = Math.min(search.page ?? 1, pageCount)
  const rows = items.slice((page - 1) * pageSize, page * pageSize)
  return {
    rows,
    total: items.length,
    page,
    pageSize,
    pageCount,
    onPage: (next: number) => update({ page: next === 1 ? undefined : next }),
    onPageSize: (size: number) =>
      update({ pageSize: size === defaultSize ? undefined : size, page: undefined }),
  }
}

export function useToastOnError(error: Error | null) {
  useEffect(() => {
    if (error) toast(messageOf(error))
  }, [error])
}
