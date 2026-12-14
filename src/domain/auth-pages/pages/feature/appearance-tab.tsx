import { useAuthPageDoc, useSaveAppearance } from '@/api/auth-themes.api'
import { useDeployment } from '@/api/deployment.api'
import { toast } from '@/components/mockup/layer'
import { messageOf } from '@/domain/branding/pages/feature/message'

import { appearancePatch, hasChanges } from '../../adapters/theme-request'
import { DARK_PALETTE_MIN_VERSION, isOlderVersion } from '../../adapters/version'
import { seedTree } from '../../model/seed'
import { themeOf, type Look } from '../../model/themes'
import type { AuthTheme, ThemeSummary } from '../../types'
import { ThemeView } from '../ui/theme-view'
import { clearDraft, draftKey, patchDraft, setLook, useDraft } from './look-store'
import { themePath } from './theme-paths'
import { useRealmIds } from './use-realm-ids'

type AppearanceTabProps = { theme: ThemeSummary; look: Look }

export function AppearanceTab({ theme, look }: AppearanceTabProps) {
  const ids = useRealmIds()
  const deployment = useDeployment(ids.deploymentId)
  const key = draftKey(ids, theme.id)
  const draft = useDraft(key)
  const save = useSaveAppearance()
  const loginSaved = theme.customisedPages.includes('login')
  const login = useAuthPageDoc(theme.id, loginSaved ? 'login' : undefined)
  const edited: AuthTheme = { ...themeOf(theme.tokens, look), ...draft }
  const patch = appearancePatch(theme.tokens, edited)
  const dirty = hasChanges(patch)
  return (
    <ThemeView
      theme={edited}
      loginTree={login.data?.document.tree ?? seedTree('login')}
      pagesDest={themePath(ids, theme.id)}
      dirty={dirty}
      saving={save.isPending}
      darkUnsupportedBy={
        isOlderVersion(deployment?.version, DARK_PALETTE_MIN_VERSION)
          ? deployment?.version
          : undefined
      }
      onPatch={(next) => patchDraft(key, next)}
      onMode={(mode) => setLook({ mode })}
      onDiscard={() => {
        clearDraft(key)
        toast('Changes discarded')
      }}
      onSave={() => {
        toast('Saving the appearance…')
        save
          .mutateAsync({ themeId: theme.id, patch })
          .then(() => {
            clearDraft(key)
            toast('Appearance saved')
          })
          .catch((error: unknown) => toast(messageOf(error)))
      }}
    />
  )
}
