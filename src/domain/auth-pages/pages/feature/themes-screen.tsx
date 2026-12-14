import { useThemes } from '@/api/auth-themes.api'
import { openDialog } from '@/components/mockup/layer'
import { Skeleton } from '@/components/ui/skeleton'
import { QueryError } from '@/domain/branding/pages/feature/query-error'

import { isFull, themeCards } from '../../model/themes'
import { ThemesList } from '../ui/themes-list'
import { useLook } from './look-store'
import { LoginThumb } from './saved-thumb'
import { NewThemeDialog } from './theme-dialogs'
import { defaultThemePath, themePath } from './theme-paths'
import { useRealmIds } from './use-realm-ids'
import { useThemeActions } from './use-theme-actions'

export function ThemesScreen() {
  const ids = useRealmIds()
  const themes = useThemes()
  const look = useLook()
  const actions = useThemeActions()
  if (!themes.data && themes.error) {
    return <QueryError error={themes.error} onRetry={() => void themes.refetch()} />
  }
  const list = themes.data
  if (!list) return <Skeleton className='h-96 w-full' />
  return (
    <ThemesList
      cards={themeCards(list)}
      full={isFull(list)}
      busy={actions.busy}
      openDest={(themeId) => themePath(ids, themeId)}
      defaultDest={defaultThemePath(ids)}
      renderThumb={(card) => <LoginThumb theme={card.theme} look={look} />}
      onNew={() => openDialog(<NewThemeDialog themes={list.themes} />)}
      onDuplicate={(theme) => actions.duplicate(list.themes, theme)}
      onActivate={actions.activate}
      onActivateDefault={actions.activateDefault}
      onDelete={(theme) => actions.remove(theme)}
    />
  )
}
