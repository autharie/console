import { useParams, useSearch } from '@tanstack/react-router'

import { useAuthPages } from '@/api/auth-pages.api'

import { pageTypeOf } from '../../data/page-types'
import { seedDoc } from '../../model/seed'
import { BuilderScreen } from './builder-screen'
import { parseBuilderSearch } from './builder-search'
import { useRealmIds } from './use-realm-ids'

export function BuilderRoute() {
  const search = parseBuilderSearch(useSearch({ strict: false }))
  const ids = useRealmIds()
  const { pageType } = useParams({ strict: false })
  const { data } = useAuthPages()
  if (!data) return null
  const type = pageTypeOf(pageType ?? 'login').id
  return (
    <BuilderScreen
      key={type}
      pageType={type}
      initial={data.docs[type] ?? seedDoc(type)}
      theme={data.theme}
      ids={ids}
      search={search}
    />
  )
}
