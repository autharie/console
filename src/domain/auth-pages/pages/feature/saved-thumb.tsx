import { useAuthPageDoc } from '@/api/auth-pages.api'
import { Skeleton } from '@/components/ui/skeleton'

import type { AuthTheme, PageTypeId } from '../../types'
import { AuthPageThumb } from '../ui/auth-page'
import { SavedNote } from '../ui/pages-list'

type SavedThumbProps = { pageType: PageTypeId; theme: AuthTheme }

export function SavedThumb({ pageType, theme }: SavedThumbProps) {
  const page = useAuthPageDoc(pageType)
  if (page.data) {
    return <AuthPageThumb tree={page.data.document.tree} theme={theme} width={1000} height={640} />
  }
  if (page.error) return <SavedNote />
  return <Skeleton className='aspect-[1000/640] w-full rounded-none' />
}
