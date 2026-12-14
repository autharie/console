import { useThemes } from '@/api/auth-themes.api'
import { Skeleton } from '@/components/ui/skeleton'
import { QueryError } from '@/domain/branding/pages/feature/query-error'

import { paletteView } from '../../adapters/theme'
import { PAGE_TYPES } from '../../data/page-types'
import { seedTree } from '../../model/seed'
import { themeOf } from '../../model/themes'
import { DefaultThemeView } from '../ui/default-theme-view'
import { PagesList, type PageCard } from '../ui/pages-list'
import { useLook } from './look-store'
import { defaultPagePath, themesPath } from './theme-paths'
import { useRealmIds } from './use-realm-ids'
import { useThemeActions } from './use-theme-actions'

export function DefaultThemeScreen() {
  const ids = useRealmIds()
  const themes = useThemes()
  const look = useLook()
  const actions = useThemeActions()
  if (!themes.data && themes.error) {
    return <QueryError error={themes.error} onRetry={() => void themes.refetch()} />
  }
  if (!themes.data) return <Skeleton className='h-96 w-full' />
  const drawn = paletteView(themeOf({}, look))
  const cards = PAGE_TYPES.map((page): PageCard => ({
    id: page.id,
    tree: seedTree(page.id),
    dest: defaultPagePath(ids, page.id),
  }))
  return (
    <DefaultThemeView
      live={themes.data.defaultLive}
      busy={actions.busy}
      backDest={themesPath(ids)}
      onActivate={actions.activateDefault}
    >
      <PagesList theme={drawn} cards={cards} />
    </DefaultThemeView>
  )
}
