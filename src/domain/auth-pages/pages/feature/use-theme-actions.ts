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
    create.mutate(copy, {
      onSuccess: (id) => {
        toast(`${copy.name} created`)
        go(themePath(ids, id))
      },
      onError: rejected,
    })
  }

  const activateTheme = (theme: ThemeSummary) =>
    confirmDialog({
      title: `Activate ${theme.name}?`,
      body: 'Your users see it on their next page load.',
      confirmLabel: 'Activate',
      onConfirm: () =>
        activate.mutate(theme.id, {
          onSuccess: () => toast(`${theme.name} is live`),
          onError: rejected,
        }),
    })

  const goBackToDefault = () =>
    confirmDialog({
      title: `Go back to the ${DEFAULT_THEME_LABEL}?`,
      body: 'Your users see the built-in pages on their next page load.',
      confirmLabel: 'Activate',
      onConfirm: () =>
        activateDefault.mutate(undefined, {
          onSuccess: () => toast(`${DEFAULT_THEME_LABEL} is live`),
          onError: rejected,
        }),
    })

  const deleteTheme = (theme: ThemeSummary, after?: () => void) =>
    confirmDialog({
      title: `Delete ${theme.name}?`,
      body: 'Its appearance and its pages are deleted. This cannot be undone.',
      confirmLabel: 'Delete theme',
      danger: true,
      onConfirm: () =>
        remove.mutate(theme.id, {
          onSuccess: () => {
            toast(`${theme.name} deleted`)
            after?.()
          },
          onError: rejected,
        }),
    })

  return {
    busy: create.isPending || activate.isPending || activateDefault.isPending || remove.isPending,
    duplicate,
    activate: activateTheme,
    activateDefault: goBackToDefault,
    remove: deleteTheme,
  }
}
