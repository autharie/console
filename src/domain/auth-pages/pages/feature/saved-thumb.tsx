import { useAuthPageDoc, useThemePack } from '@/api/auth-themes.api'
import { Skeleton } from '@/components/ui/skeleton'

import { paletteView } from '../../adapters/theme'
import { pageSource } from '../../adapters/theme-pack'
import { seedTree } from '../../model/seed'
import { themeOf, type Look } from '../../model/themes'
import type { AuthTheme, PageTypeId, ThemeSummary } from '../../types'
import { AuthPageThumb } from '../ui/auth-page'
import { SavedNote } from '../ui/pages-list'

type SavedThumbProps = { themeId: string; pageType: PageTypeId; theme: AuthTheme }

export function SavedThumb({ themeId, pageType, theme }: SavedThumbProps) {
  const page = useAuthPageDoc(themeId, pageType)
  if (page.data) {
    return <AuthPageThumb tree={page.data.document.tree} theme={theme} width={1000} height={640} />
  }
  if (page.error) return <SavedNote />
  return <Skeleton className='aspect-[1000/640] w-full rounded-none' />
}

type LoginThumbProps = { theme: ThemeSummary | null; look: Look }

export function LoginThumb({ theme, look }: LoginThumbProps) {
  const drawn = paletteView(themeOf(theme?.tokens ?? {}, look))
  const saved = theme?.customisedPages.includes('login') ?? false
  const { view } = useThemePack(saved ? theme?.id : undefined)
  if (!theme || !saved) {
    return <AuthPageThumb tree={seedTree('login')} theme={drawn} width={1000} height={640} />
  }
  const source = pageSource(view, 'login', theme.customisedPages)
  if (source.kind === 'tree') {
    return <AuthPageThumb tree={source.tree} theme={drawn} width={1000} height={640} />
  }
  if (source.kind === 'wait') return <Skeleton className='aspect-[1000/640] w-full rounded-none' />
  return <SavedThumb themeId={theme.id} pageType='login' theme={drawn} />
}
