import { paletteView } from '../../adapters/theme'
import { PAGE_TYPES } from '../../data/page-types'
import { seedTree } from '../../model/seed'
import { themeOf, type Look } from '../../model/themes'
import type { ThemeSummary } from '../../types'
import { PagesList, type PageCard } from '../ui/pages-list'
import { SavedThumb } from './saved-thumb'
import { pageEditPath } from './theme-paths'
import { useRealmIds } from './use-realm-ids'

type ThemePagesProps = { theme: ThemeSummary; look: Look }

export function ThemePages({ theme, look }: ThemePagesProps) {
  const ids = useRealmIds()
  const drawn = paletteView(themeOf(theme.tokens, look))
  const cards = PAGE_TYPES.map((page): PageCard => {
    const saved = theme.customisedPages.includes(page.id)
    return {
      id: page.id,
      tree: saved ? null : seedTree(page.id),
      saved,
      dest: pageEditPath(ids, theme.id, page.id),
    }
  })
  return (
    <PagesList
      theme={drawn}
      cards={cards}
      renderSaved={(id) => <SavedThumb themeId={theme.id} pageType={id} theme={drawn} />}
    />
  )
}
