import { useThemePack } from '@/api/auth-themes.api'
import { Skeleton } from '@/components/ui/skeleton'

import { paletteView } from '../../adapters/theme'
import { pageSource } from '../../adapters/theme-pack'
import { PAGE_TYPES } from '../../data/page-types'
import { themeOf, type Look } from '../../model/themes'
import type { ThemeSummary } from '../../types'
import { PagesList, type PageCard } from '../ui/pages-list'
import { SavedThumb } from './saved-thumb'
import { pageEditPath } from './theme-paths'
import { useRealmIds } from './use-realm-ids'

type ThemePagesProps = { theme: ThemeSummary; look: Look }

export function ThemePages({ theme, look }: ThemePagesProps) {
  const ids = useRealmIds()
  const { view } = useThemePack(theme.id)
  const drawn = paletteView(themeOf(theme.tokens, look))
  const cards = PAGE_TYPES.map((page): PageCard => {
    const source = pageSource(view, page.id, theme.customisedPages)
    return {
      id: page.id,
      tree: source.kind === 'tree' ? source.tree : null,
      saved: theme.customisedPages.includes(page.id),
      dest: pageEditPath(ids, theme.id, page.id),
    }
  })
  return (
    <PagesList
      theme={drawn}
      cards={cards}
      renderSaved={(id) =>
        view.kind === 'loading' ? (
          <Skeleton className='aspect-[1000/640] w-full rounded-none' />
        ) : (
          <SavedThumb themeId={theme.id} pageType={id} theme={drawn} />
        )
      }
    />
  )
}
