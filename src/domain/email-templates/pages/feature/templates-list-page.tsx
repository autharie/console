import { useSearch } from '@tanstack/react-router'

import { useEmailTemplates } from '@/api/email-template.api'
import { paginate } from '@/components/mockup'
import { Spinner } from '@/components/ui/spinner'
import { go, realmPath, withSearch } from '@/lib/nav'
import { parseListSearch, withPageReset, type ListSearch } from '@/lib/search'

import { TemplatesTable } from '../ui/templates-table'
import { useRealmIds } from './use-realm-ids'

const DEFAULT_PAGE_SIZE = 10

export function TemplatesListPage() {
  const ids = useRealmIds()
  const search = parseListSearch(useSearch({ strict: false }))
  const { data } = useEmailTemplates()
  if (!data) return <Spinner />

  const page = search.page ?? 1
  const pageSize = search.pageSize ?? DEFAULT_PAGE_SIZE
  const view = paginate(data, page, pageSize)

  const base = () => realmPath(ids.orgId, ids.deploymentId, ids.realmId, 'branding/templates')
  const navigate = (next: ListSearch) => {
    const query: Record<string, string> = {}
    if (next.page) query.page = String(next.page)
    if (next.pageSize) query.pageSize = String(next.pageSize)
    go(withSearch(base(), query))
  }

  return (
    <TemplatesTable
      rows={view.rows}
      page={page}
      pageSize={pageSize}
      total={view.total}
      onEdit={(id) =>
        go(realmPath(ids.orgId, ids.deploymentId, ids.realmId, `branding/templates/${id}/edit`))
      }
      onPage={(next) => navigate({ ...search, page: next === 1 ? undefined : next })}
      onPageSize={(size) =>
        navigate(withPageReset(search, { pageSize: size === DEFAULT_PAGE_SIZE ? undefined : size }))
      }
    />
  )
}
