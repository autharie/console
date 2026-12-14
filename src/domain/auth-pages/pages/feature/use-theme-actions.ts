import {
  useActivateDefault,
  useActivateTheme,
  useCreateTheme,
  useDeleteTheme,
} from '@/api/auth-themes.api'
import { confirmDialog, toast } from '@/components/mockup/layer'
import { messageOf } from '@/domain/branding/pages/feature/message'
import { go } from '@/lib/nav'

import { DEFAULT_THEME_LABEL, duplicateOf } from '../../model/themes'
import type { ThemeSummary } from '../../types'
import { themePath } from './theme-paths'
import { useRealmIds } from './use-realm-ids'

const rejected = (error: unknown) => toast(messageOf(error))

export function useThemeActions() {
  const ids = useRealmIds()
  const create = useCreateTheme()
  const activate = useActivateTheme()
  const activateDefault = useActivateDefault()
  const remove = useDeleteTheme()

  const duplicate = (themes: ReadonlyArray<ThemeSummary>, source: ThemeSummary) => {
    const copy = duplicateOf(themes, source)
    toast(`Creating ${copy.name}…`)
    create
      .mutateAsync(copy)
      .then((id) => {
        toast(`${copy.name} created`)
        go(themePath(ids, id))
      })
      .catch(rejected)
  }

  const activateTheme = (theme: ThemeSummary) =>
    confirmDialog({
      title: `Activate ${theme.name}?`,
      body: 'Your users see it on their next page load.',
      confirmLabel: 'Activate',
      onConfirm: () => {
        toast(`Activating ${theme.name}…`)
        activate
          .mutateAsync(theme.id)
          .then(() => toast(`${theme.name} is live`))
          .catch(rejected)
      },
    })

  const goBackToDefault = () =>
    confirmDialog({
      title: `Go back to the ${DEFAULT_THEME_LABEL}?`,
      body: 'Your users see the built-in pages on their next page load.',
      confirmLabel: 'Activate',
      onConfirm: () => {
        toast(`Activating the ${DEFAULT_THEME_LABEL}…`)
        activateDefault
          .mutateAsync()
          .then(() => toast(`${DEFAULT_THEME_LABEL} is live`))
          .catch(rejected)
      },
    })

  const deleteTheme = (theme: ThemeSummary, after?: () => void) =>
    confirmDialog({
      title: `Delete ${theme.name}?`,
      body: 'Its appearance and its pages are deleted. This cannot be undone.',
      confirmLabel: 'Delete theme',
      danger: true,
      onConfirm: () => {
        toast(`Deleting ${theme.name}…`)
        remove
          .mutateAsync(theme.id)
          .then(() => {
            toast(`${theme.name} deleted`)
            after?.()
          })
          .catch(rejected)
      },
    })

  return {
    busy: create.isPending || activate.isPending || activateDefault.isPending || remove.isPending,
    duplicate,
    activate: activateTheme,
    activateDefault: goBackToDefault,
    remove: deleteTheme,
  }
}
