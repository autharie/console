import { useEmailTemplates } from '@/api/email-template.api'
import { useSlowWait } from '@/api/identity.api'
import { pagedTotal } from '@/domain/identity/adapters/application'
import { DEFAULT_PAGE_SIZE } from '@/domain/identity/pages/feature/search'
import { QueryGate } from '@/domain/identity/pages/feature/query-state'
import { useSearchState, useSheetFromUrl } from '@/domain/identity/pages/feature/url'

import { TemplatesPage } from '../ui/templates-page'
import { parseTemplates } from './search'
import { useOpenBuilder, useQueuedBuilder } from './use-open-builder'

const SLOW_AFTER_MS = 20_000

export function TemplatesFeature() {
  const [search, update] = useSearchState(parseTemplates)
  const openBuilder = useOpenBuilder()
  useSheetFromUrl(search.sheet)
  useQueuedBuilder(search.sheet)
  const pageSize = search.pageSize ?? DEFAULT_PAGE_SIZE
  const page = search.page ?? 1
  const query = useEmailTemplates(page, pageSize, search.type)
  const slow = useSlowWait(query.isLoading, SLOW_AFTER_MS)
  const data = query.data

  return (
    <QueryGate
      title='Email templates'
      isLoading={query.isLoading || !data}
      error={query.error}
      retry={() => void query.refetch()}
      hint={
        slow
          ? 'The data plane is slow to answer. Still waiting…'
          : 'Asking the data plane for the email templates…'
      }
    >
      {data ? (
        <TemplatesPage
          rows={data.rows}
          total={pagedTotal(page, pageSize, data.rows.length, data.hasMore)}
          page={page}
          pageSize={pageSize}
          type={search.type}
          onType={(type) => update({ type, page: undefined })}
          onPage={(next) => update({ page: next === 1 ? undefined : next })}
          onPageSize={(size) =>
            update({ pageSize: size === DEFAULT_PAGE_SIZE ? undefined : size, page: undefined })
          }
          onOpen={(t) => update({ sheet: `template:${t.id}` })}
          onEdit={(t) => openBuilder(t.id)}
          onNew={() => update({ sheet: 'newtemplate' })}
        />
      ) : null}
    </QueryGate>
  )
}
