import { useParams, useSearch } from '@tanstack/react-router'

import { useThemes } from '@/api/auth-themes.api'
import { Callout } from '@/components/mockup'
import { openDialog } from '@/components/mockup/layer'
import { NavLink } from '@/components/shell/nav-link'
import { buttonVariants } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { QueryError } from '@/domain/branding/pages/feature/query-error'
import { go } from '@/lib/nav'
import { cn } from '@/lib/utils'

import { customisedLabel, findTheme, isFull } from '../../model/themes'
import { ThemeHeader } from '../ui/theme-header'
import { AppearanceTab } from './appearance-tab'
import { useLook } from './look-store'
import { RenameThemeDialog } from './theme-dialogs'
import { ThemePages } from './theme-pages'
import { parseThemeSearch, themePath, themesPath } from './theme-paths'
import { useRealmIds } from './use-realm-ids'
import { useThemeActions } from './use-theme-actions'

export function ThemeScreen() {
  const ids = useRealmIds()
  const { themeId = '' } = useParams({ strict: false })
  const tab = parseThemeSearch(useSearch({ strict: false })).tab ?? 'pages'
  const themes = useThemes()
  const look = useLook()
  const actions = useThemeActions()
  if (!themes.data && themes.error) {
    return <QueryError error={themes.error} onRetry={() => void themes.refetch()} />
  }
  const list = themes.data
  if (!list) return <Skeleton className='h-96 w-full' />
  const theme = findTheme(list, themeId)
  if (!theme) {
    return (
      <Callout
        tone='wa'
        icon='tri'
        actions={
          <NavLink dest={themesPath(ids)} className={cn(buttonVariants({ size: 'sm' }))}>
            Back to themes
          </NavLink>
        }
      >
        The theme was not found.
      </Callout>
    )
  }
  return (
    <ThemeHeader
      name={theme.name}
      live={theme.live}
      summary={customisedLabel(theme)}
      full={isFull(list)}
      busy={actions.busy}
      backDest={themesPath(ids)}
      tab={tab}
      onTab={(next) => go(themePath(ids, theme.id, next))}
      onRename={() => openDialog(<RenameThemeDialog theme={theme} themes={list.themes} />)}
      onDuplicate={() => actions.duplicate(list.themes, theme)}
      onActivate={() => actions.activate(theme)}
      onDelete={() => actions.remove(theme, () => go(themesPath(ids)))}
    >
      {tab === 'appearance' ? (
        <AppearanceTab key={theme.id} theme={theme} look={look} />
      ) : (
        <ThemePages theme={theme} look={look} />
      )}
    </ThemeHeader>
  )
}
